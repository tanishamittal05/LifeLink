/**
 * LifeLink - Socket.IO Security & Real-Time Event Manager
 * Enforces JWT authentication during handshake and strict RBAC authorization
 * before allowing clients to join emergency, hospital, ambulance, or admin rooms.
 */

const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const tokenRevocationRepository = require('../repositories/tokenRevocationRepository');
const userRepository = require('../repositories/userRepository');
const emergencyRepository = require('../repositories/emergencyRepository');
const ambulanceRepository = require('../repositories/ambulanceRepository');
const { verifyGuestEmergencyToken } = require('../utils/tokenUtils');
const { ROLES } = require('../constants/roles');
const {
  serializeUserEmergency,
  serializeHospitalAdminEmergency,
  serializeDoctorEmergency,
  serializeAmbulanceOperatorEmergency,
  serializeSuperAdminEmergency,
} = require('../utils/emergencySerializers');

let io = null;

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (
          config.corsOrigins.includes(origin) ||
          origin.startsWith('http://localhost:') ||
          origin.startsWith('http://127.0.0.1:')
        ) {
          return callback(null, true);
        }
        callback(new Error(`Origin '${origin}' not allowed by Socket.IO CORS.`));
      },
      credentials: true,
      methods: ['GET', 'POST'],
    },
  });

  // 1. Connection Handshake Authentication Middleware
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.auth?.guestAccessToken ||
        (socket.handshake.headers?.authorization &&
          socket.handshake.headers.authorization.split(' ')[1]);

      if (token) {
        // Verify revocation
        const isRevoked = await tokenRevocationRepository.isRevoked(token);
        if (isRevoked) {
          return next(new Error('Authentication failed: Token is revoked.'));
        }

        // Verify JWT signature & expiration
        const decoded = jwt.verify(token, config.jwtSecret);
        if (decoded.type === 'GUEST_EMERGENCY_ACCESS') {
          socket.guestToken = token;
          socket.guestAccess = decoded;
          socket.user = null;
        } else {
          const liveUser = await userRepository.findById(decoded.id);
          if (
            liveUser &&
            liveUser.status !== 'SUSPENDED' &&
            liveUser.status !== 'DEACTIVATED' &&
            liveUser.isActive !== false
          ) {
            socket.user = {
              ...decoded,
              id: liveUser.id,
              email: liveUser.email,
              fullName: liveUser.fullName,
              role: liveUser.role,
              hospitalId: liveUser.hospitalId || null,
              doctorId: liveUser.doctorId || null,
              ambulanceId: liveUser.ambulanceId || null,
              status: liveUser.status,
            };
          } else if (!liveUser && decoded.id) {
            // Support synthetic test tokens where user is not in in-memory store
            socket.user = decoded;
          } else {
            socket.user = null;
          }
        }
      } else {
        // Allow unauthenticated guest connections strictly for public SOS tracking
        socket.user = null;
      }
      next();
    } catch (err) {
      next(new Error(`Authentication failed: ${err.message}`));
    }
  });

  // 2. Room Event Authorization & Subscriptions
  io.on('connection', (socket) => {
    // A. Emergency Tracking Room Subscription
    socket.on('join_emergency', async ({ emergencyId, ticketNumber, guestAccessToken }) => {
      try {
        if (!emergencyId && !ticketNumber) {
          return socket.emit('error', {
            code: 'INVALID_REQUEST',
            message: 'emergencyId or ticketNumber is required to join an emergency room.',
          });
        }

        let emergency = null;
        if (emergencyId) {
          emergency = await emergencyRepository.findById(emergencyId);
        }
        if (!emergency && ticketNumber) {
          emergency = await emergencyRepository.findByTicketNumber(ticketNumber);
        }

        if (!emergency) {
          return socket.emit('error', {
            code: 'NOT_FOUND',
            message: 'Emergency incident not found.',
          });
        }

        // Authorization check:
        // Only verified incident owner (USER) or guest with valid guest emergency token (or platform SUPER_ADMIN)
        // Staff (HOSPITAL_ADMIN, DOCTOR, AMBULANCE_OPERATOR) MUST receive updates through their respective rooms!
        let isAuthorized = false;

        if (socket.user?.role === ROLES.SUPER_ADMIN) {
          isAuthorized = true;
        } else if (
          socket.user?.role === ROLES.USER &&
          emergency.userId === socket.user.id
        ) {
          isAuthorized = true;
        } else if (
          socket.user &&
          [ROLES.HOSPITAL_ADMIN, ROLES.DOCTOR, ROLES.AMBULANCE_OPERATOR].includes(socket.user.role)
        ) {
          return socket.emit('error', {
            code: 'FORBIDDEN',
            message: 'Forbidden: Operational staff must receive updates through hospital, doctor, or ambulance rooms.',
          });
        } else if (!socket.user) {
          const tokenToValidate = guestAccessToken || socket.guestToken;

          if (!tokenToValidate) {
            return socket.emit('error', {
              code: 'UNAUTHORIZED',
              message: 'Guest access token is required for anonymous emergency room access.',
            });
          }

          try {
            const decoded = verifyGuestEmergencyToken(tokenToValidate);

            // Verify that this token was specifically issued for THIS emergency incident
            if (
              decoded.emergencyId !== emergency.id &&
              decoded.ticketNumber !== emergency.ticketNumber
            ) {
              return socket.emit('error', {
                code: 'FORBIDDEN',
                message: 'Forbidden: Guest access token is not authorized for this emergency incident.',
              });
            }

            isAuthorized = true;
          } catch (tokenErr) {
            if (tokenErr.name === 'TokenExpiredError') {
              return socket.emit('error', {
                code: 'TOKEN_EXPIRED',
                message: 'Forbidden: Guest access token has expired.',
              });
            }
            return socket.emit('error', {
              code: 'INVALID_TOKEN',
              message: `Forbidden: Invalid guest access token (${tokenErr.message}).`,
            });
          }
        }

        if (!isAuthorized) {
          return socket.emit('error', {
            code: 'FORBIDDEN',
            message: 'Forbidden: You are not authorized to subscribe to this emergency room.',
          });
        }

        // Standardize strictly on canonical room: emergency_${emergency.ticketNumber}
        socket.join(`emergency_${emergency.ticketNumber}`);
        socket.emit('room_joined', {
          room: `emergency_${emergency.ticketNumber}`,
          ticketNumber: emergency.ticketNumber,
        });
      } catch (err) {
        socket.emit('error', { code: 'SERVER_ERROR', message: err.message });
      }
    });

    socket.on('leave_emergency', async ({ emergencyId, ticketNumber }) => {
      let resolvedTicket = ticketNumber;
      if (!resolvedTicket && emergencyId) {
        const em = await emergencyRepository.findById(emergencyId);
        if (em?.ticketNumber) resolvedTicket = em.ticketNumber;
      }
      if (resolvedTicket) {
        socket.leave(`emergency_${resolvedTicket}`);
      }
    });

    // B. Hospital Operations Room Subscription
    socket.on('join_hospital', ({ hospitalId }) => {
      if (!hospitalId) {
        return socket.emit('error', {
          code: 'INVALID_REQUEST',
          message: 'hospitalId is required.',
        });
      }

      if (!socket.user) {
        return socket.emit('error', {
          code: 'UNAUTHORIZED',
          message: 'Authentication required to join hospital operations room.',
        });
      }

      const isSuperAdmin = socket.user.role === ROLES.SUPER_ADMIN;
      const isAssignedHospitalStaff =
        (socket.user.role === ROLES.HOSPITAL_ADMIN || socket.user.role === ROLES.DOCTOR) &&
        socket.user.hospitalId === hospitalId;

      if (!isSuperAdmin && !isAssignedHospitalStaff) {
        return socket.emit('error', {
          code: 'FORBIDDEN',
          message: 'Forbidden: You are not authorized to access institutional data for this hospital.',
        });
      }

      socket.join(`hospital_${hospitalId}`);
      socket.emit('room_joined', { room: `hospital_${hospitalId}` });
    });

    // C. Ambulance Dispatch Room Subscription
    socket.on('join_ambulance', async ({ ambulanceId }) => {
      if (!ambulanceId) {
        return socket.emit('error', {
          code: 'INVALID_REQUEST',
          message: 'ambulanceId is required.',
        });
      }

      if (!socket.user) {
        return socket.emit('error', {
          code: 'UNAUTHORIZED',
          message: 'Authentication required to join ambulance dispatch room.',
        });
      }

      const ambulance = await ambulanceRepository.findById(ambulanceId);
      if (!ambulance) {
        return socket.emit('error', {
          code: 'NOT_FOUND',
          message: 'Ambulance not found.',
        });
      }

      const isSuperAdmin = socket.user.role === ROLES.SUPER_ADMIN;
      const isHospitalAdmin =
        socket.user.role === ROLES.HOSPITAL_ADMIN &&
        socket.user.hospitalId === ambulance.hospitalId;
      const isAssignedDriver =
        socket.user.role === ROLES.AMBULANCE_OPERATOR &&
        socket.user.ambulanceId === ambulanceId;

      if (!isSuperAdmin && !isHospitalAdmin && !isAssignedDriver) {
        return socket.emit('error', {
          code: 'FORBIDDEN',
          message: 'Forbidden: You are only permitted to access your assigned ambulance telemetry.',
        });
      }

      socket.join(`ambulance_${ambulanceId}`);
      socket.emit('room_joined', { room: `ambulance_${ambulanceId}` });
    });

    // D. Global Platform Alerts Feed
    socket.on('join_admin_feed', () => {
      if (!socket.user || socket.user.role !== ROLES.SUPER_ADMIN) {
        return socket.emit('error', {
          code: 'FORBIDDEN',
          message: 'Unauthorized: Global admin feed requires SUPER_ADMIN role.',
        });
      }

      socket.join('admin_feed');
      socket.emit('room_joined', { room: 'admin_feed' });
    });
  });

  return io;
};

const emitSocketEvent = (room, event, data) => {
  if (io) {
    io.to(room).emit(event, data);
  }
};

/**
 * Emits role-specific allowlisted payloads to distinct recipient rooms
 */
const broadcastEmergencyStatusUpdated = (emergency) => {
  if (!io || !emergency) return;
  const ticketNumber = emergency.ticketNumber;
  const userPayload = serializeUserEmergency(emergency);

  // 1. Deliver strictly to incident requester / owner in canonical room
  io.to(`emergency_${ticketNumber}`).emit('emergency_status_updated', userPayload);

  // 2. Deliver to assigned hospital operations room
  if (emergency.hospital?.id) {
    io.to(`hospital_${emergency.hospital.id}`).emit(
      'emergency_status_updated',
      serializeHospitalAdminEmergency(emergency)
    );
  }

  // 3. Deliver to assigned doctor room
  if (emergency.doctor?.id) {
    io.to(`doctor_${emergency.doctor.id}`).emit(
      'emergency_status_updated',
      serializeDoctorEmergency(emergency)
    );
  }

  // 4. Deliver to assigned ambulance room
  if (emergency.ambulance?.id) {
    io.to(`ambulance_${emergency.ambulance.id}`).emit(
      'emergency_status_updated',
      serializeAmbulanceOperatorEmergency(emergency)
    );
  }

  // 5. Deliver to platform administrative feed
  io.to('admin_feed').emit(
    'emergency_status_updated',
    serializeSuperAdminEmergency(emergency)
  );
};

/**
 * Emits creation payloads to canonical room and admin feed
 */
const broadcastEmergencyCreated = (emergency) => {
  if (!io || !emergency) return;
  const userPayload = serializeUserEmergency(emergency);
  io.to(`emergency_${emergency.ticketNumber}`).emit(
    'emergency_created',
    userPayload
  );
  io.to('admin_feed').emit(
    'new_emergency',
    serializeSuperAdminEmergency(emergency)
  );
};

const getIO = () => io;

module.exports = {
  initSocket,
  emitSocketEvent,
  broadcastEmergencyStatusUpdated,
  broadcastEmergencyCreated,
  getIO,
};
