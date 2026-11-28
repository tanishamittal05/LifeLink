/**
 * LifeLink - Emergency Service (Module 2)
 * Coordinates zero-registration SOS, incident lifecycles, real-time broadcasts, and cancellations.
 */

const emergencyRepository = require('../repositories/emergencyRepository');
const hospitalRepository = require('../repositories/hospitalRepository');
const ambulanceRepository = require('../repositories/ambulanceRepository');
const auditLogRepository = require('../repositories/auditLogRepository');
const { EMERGENCY_STATUS } = require('../constants/statuses');
const { EMERGENCY_CATEGORIES } = require('../constants/emergencyCategories');
const { PROTOTYPE_DISCLAIMER } = require('../utils/seedData');
const { generateGuestEmergencyToken, verifyGuestEmergencyToken } = require('../utils/tokenUtils');
const { emitSocketEvent, broadcastEmergencyStatusUpdated, broadcastEmergencyCreated } = require('../socket/socketManager');
const {
  serializePublicStatus,
  serializeUserEmergency,
  serializeHospitalAdminEmergency,
  serializeDoctorEmergency,
  serializeAmbulanceOperatorEmergency,
  serializeSuperAdminEmergency,
  serializeEmergencyForCaller,
} = require('../utils/emergencySerializers');

// Valid state machine transitions
const ALLOWED_TRANSITIONS = {
  [EMERGENCY_STATUS.INITIATED]: [
    EMERGENCY_STATUS.HOSPITAL_SELECTED,
    EMERGENCY_STATUS.AMBULANCE_REQUESTED,
    EMERGENCY_STATUS.CANCELLED,
  ],
  [EMERGENCY_STATUS.HOSPITAL_SELECTED]: [
    EMERGENCY_STATUS.AMBULANCE_REQUESTED,
    EMERGENCY_STATUS.DISPATCHED,
    EMERGENCY_STATUS.ON_THE_WAY,
    EMERGENCY_STATUS.CANCELLED,
  ],
  [EMERGENCY_STATUS.AMBULANCE_REQUESTED]: [
    EMERGENCY_STATUS.DISPATCHED,
    EMERGENCY_STATUS.ON_THE_WAY,
    EMERGENCY_STATUS.CANCELLED,
  ],
  [EMERGENCY_STATUS.DISPATCHED]: [
    EMERGENCY_STATUS.ON_THE_WAY,
    EMERGENCY_STATUS.AT_SCENE,
    EMERGENCY_STATUS.CANCELLED,
  ],
  [EMERGENCY_STATUS.ON_THE_WAY]: [
    EMERGENCY_STATUS.AT_SCENE,
    EMERGENCY_STATUS.PATIENT_PICKED_UP,
    EMERGENCY_STATUS.CANCELLED,
  ],
  [EMERGENCY_STATUS.AT_SCENE]: [
    EMERGENCY_STATUS.PATIENT_PICKED_UP,
    EMERGENCY_STATUS.HOSPITAL_REACHED,
    EMERGENCY_STATUS.CANCELLED,
  ],
  [EMERGENCY_STATUS.PATIENT_PICKED_UP]: [
    EMERGENCY_STATUS.HOSPITAL_REACHED,
    EMERGENCY_STATUS.CANCELLED,
  ],
  [EMERGENCY_STATUS.HOSPITAL_REACHED]: [
    EMERGENCY_STATUS.COMPLETED,
  ],
  [EMERGENCY_STATUS.COMPLETED]: [],
  [EMERGENCY_STATUS.CANCELLED]: [],
};

class EmergencyService {
  /**
   * Public Zero-Registration Emergency SOS
   */
  async createEmergency(data, user = null, ipAddress = '127.0.0.1') {
    const categoryId = (data.categoryId || 'other').toLowerCase();
    const matchedCategory = EMERGENCY_CATEGORIES.find((c) => c.id === categoryId);

    // Determine location acquisition mode and coordinates safely
    let lat = null;
    let lon = null;
    let acquisitionMode = 'UNKNOWN';
    let address = 'Location unknown - emergency dispatch callback required';
    let hasCoordinates = false;
    let isLocationConfirmed = false;

    if (data.location) {
      if (typeof data.location.lat === 'number' && typeof data.location.lon === 'number') {
        lat = data.location.lat;
        lon = data.location.lon;
        hasCoordinates = true;
        isLocationConfirmed = true;
        acquisitionMode =
          data.location.acquisitionMode === 'MANUAL_MAP_PIN'
            ? 'MANUAL_MAP_PIN'
            : 'BROWSER_GPS';
        address =
          data.location.address || `GPS Coordinates: ${lat.toFixed(5)}, ${lon.toFixed(5)}`;
      } else if (data.location.address && data.location.address.trim().length > 0) {
        // Landmark or address text provided without confirmed device coordinates
        acquisitionMode = 'LANDMARK_TEXT';
        address = data.location.address.trim();
        hasCoordinates = false;
        isLocationConfirmed = false;
      } else {
        // GPS denied or location unavailable without address
        acquisitionMode = 'UNKNOWN';
        address = 'Location unknown - emergency dispatch callback required';
        hasCoordinates = false;
        isLocationConfirmed = false;
      }
    }

    const location = {
      address,
      lat, // Strictly null if coordinates are not provided; NEVER arbitrary defaults!
      lon, // Strictly null if coordinates are not provided; NEVER arbitrary defaults!
      acquisitionMode,
      hasCoordinates,
      isLocationConfirmed,
    };

    const emergency = await emergencyRepository.create({
      callerPhone: data.callerPhone || null,
      callerName: data.callerName || (user ? user.fullName : 'Emergency Bystander'),
      userId: user ? user.id : null,
      categoryId,
      categoryName: matchedCategory ? matchedCategory.name : 'General Medical Emergency',
      location,
      notes: data.notes || '',
      status: EMERGENCY_STATUS.INITIATED,
    });

    // Broadcast real-time notifications
    broadcastEmergencyCreated(emergency);

    // Log incident creation
    await auditLogRepository.create({
      userId: user ? user.id : 'ANONYMOUS_CALLER',
      userName: user ? user.fullName : emergency.callerName,
      role: user ? user.role : 'GUEST',
      action: 'SOS_INITIATED',
      resourceType: 'EMERGENCY',
      resourceId: emergency.id,
      details: `Emergency ticket ${emergency.ticketNumber} initiated for ${emergency.categoryName}`,
      ipAddress,
    });

    // If anonymous emergency, generate cryptographically secure guest access token
    let guestAccessToken = null;
    if (!user) {
      guestAccessToken = generateGuestEmergencyToken(emergency);
      await emergencyRepository.update(emergency.id, { guestAccessToken });
      emergency.guestAccessToken = guestAccessToken;
    }

    const serialized = serializeEmergencyForCaller(emergency, user, Boolean(guestAccessToken));

    return {
      ...serialized,
      guestAccessToken,
      is_prototype_request: true,
      disclaimer: PROTOTYPE_DISCLAIMER,
      triageGuidance: matchedCategory ? matchedCategory.description : null,
    };
  }

  /**
   * Get single emergency by ID or Ticket Number with dual-tier security
   */
  async getEmergency(idOrTicketNumber, user = null, guestToken = null) {
    let emergency = await emergencyRepository.findById(idOrTicketNumber);
    if (!emergency) {
      emergency = await emergencyRepository.findByTicketNumber(idOrTicketNumber);
    }

    if (!emergency) {
      throw { statusCode: 404, message: `Emergency '${idOrTicketNumber}' not found.` };
    }

    let hasGuestAccess = false;
    if (guestToken) {
      try {
        const decoded = verifyGuestEmergencyToken(guestToken);
        if (decoded.emergencyId === emergency.id || decoded.ticketNumber === emergency.ticketNumber) {
          hasGuestAccess = true;
        }
      } catch (err) {
        hasGuestAccess = false;
      }
    }

    const serialized = serializeEmergencyForCaller(emergency, user, hasGuestAccess);

    return {
      ...serialized,
      is_prototype_request: true,
      disclaimer: PROTOTYPE_DISCLAIMER,
    };
  }

  /**
   * Advance or update emergency status along finite state machine
   * Requesters (Guests / Users) are strictly blocked from invoking this endpoint directly.
   */
  async updateStatus(id, newStatus, extraData = {}, user = null, ipAddress = '127.0.0.1') {
    const emergency = await emergencyRepository.findById(id);
    if (!emergency) {
      throw { statusCode: 404, message: `Emergency '${id}' not found.` };
    }

    const currentStatus = emergency.status;
    const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];

    // Allow super admin or authorized operators to transition along valid FSM paths
    if (!allowed.includes(newStatus) && user?.role !== 'SUPER_ADMIN') {
      throw {
        statusCode: 400,
        message: `Invalid status transition from '${currentStatus}' to '${newStatus}'. Allowed: ${allowed.join(', ') || 'None'}`,
      };
    }

    if (newStatus === EMERGENCY_STATUS.DISPATCHED) {
      throw {
        statusCode: 400,
        message: 'The DISPATCHED status cannot be set manually. Use the dedicated dispatch ambulance endpoint.',
      };
    }

    const OPERATIONAL_ROLES = ['SUPER_ADMIN', 'HOSPITAL_ADMIN', 'DOCTOR', 'AMBULANCE_OPERATOR'];
    if (!user || !OPERATIONAL_ROLES.includes(user.role)) {
      throw {
        statusCode: 403,
        message: 'Forbidden: Citizen users and guests are not permitted to manually alter operational status. Please use dedicated requester endpoints (/select-hospital, /request-ambulance, /cancel).',
      };
    }

    // Role-specific operational boundary enforcement
    if (user.role === 'AMBULANCE_OPERATOR') {
      if (emergency.ambulance?.id !== user.ambulanceId) {
        throw {
          statusCode: 403,
          message: 'Forbidden: You can only update operational status for your assigned ambulance mission.',
        };
      }
    } else if (user.role === 'HOSPITAL_ADMIN') {
      if (emergency.hospital?.id && emergency.hospital.id !== user.hospitalId) {
        throw {
          statusCode: 403,
          message: 'Forbidden: You can only update emergencies assigned to your hospital.',
        };
      }
    } else if (user.role === 'DOCTOR') {
      if (
        emergency.doctor?.id !== user.doctorId &&
        emergency.hospital?.id !== user.hospitalId
      ) {
        throw {
          statusCode: 403,
          message: 'Forbidden: You can only update emergencies assigned to you or your hospital.',
        };
      }
    }

    const updated = await emergencyRepository.updateStatus(id, newStatus, extraData);

    // Broadcast role-isolated status change
    broadcastEmergencyStatusUpdated(updated);

    // Audit log status transition
    await auditLogRepository.create({
      userId: user ? user.id : 'SYSTEM',
      userName: user ? user.fullName : 'Operator',
      role: user ? user.role : 'SYSTEM',
      action: 'UPDATE_EMERGENCY_STATUS',
      resourceType: 'EMERGENCY',
      resourceId: id,
      details: `Status changed from ${currentStatus} to ${newStatus}`,
      ipAddress,
    });

    const serialized = serializeEmergencyForCaller(updated, user, false);

    return {
      ...serialized,
      is_prototype_request: true,
      disclaimer: PROTOTYPE_DISCLAIMER,
    };
  }

  /**
   * Select destination hospital for an emergency
   */
  async selectHospital(id, hospitalId, user = null, guestToken = null, ipAddress = '127.0.0.1') {
    const emergency = await emergencyRepository.findById(id);
    if (!emergency) {
      throw { statusCode: 404, message: `Emergency '${id}' not found.` };
    }

    // Check authorization: guest token, owner, or staff
    let isAuthorized = false;
    let hasGuestAccess = false;
    if (guestToken) {
      try {
        const decoded = verifyGuestEmergencyToken(guestToken);
        if (decoded.emergencyId === emergency.id || decoded.ticketNumber === emergency.ticketNumber) {
          isAuthorized = true;
          hasGuestAccess = true;
        }
      } catch (err) {}
    }

    if (user) {
      if (['SUPER_ADMIN', 'HOSPITAL_ADMIN', 'DOCTOR', 'AMBULANCE_OPERATOR'].includes(user.role)) {
        isAuthorized = true;
      } else if (user.role === 'USER' && emergency.userId === user.id) {
        isAuthorized = true;
      }
    } else if (!guestToken && emergency.userId === null) {
      isAuthorized = true;
      hasGuestAccess = true;
    }

    if (!isAuthorized) {
      if (!user && !guestToken) {
        throw { statusCode: 401, message: 'Authentication or valid guest access token is required.' };
      }
      throw {
        statusCode: 403,
        message: 'Forbidden: You are not authorized to select hospital for this emergency incident.',
      };
    }

    const hospital = await hospitalRepository.findById(hospitalId);
    if (!hospital) {
      throw { statusCode: 404, message: `Hospital '${hospitalId}' not found.` };
    }

    const hospitalSnapshot = {
      id: hospital.id,
      name: hospital.name,
      address: hospital.address,
      phone: hospital.emergencyPhone || hospital.primaryPhone,
      lat: hospital.coordinates ? hospital.coordinates.lat : (hospital.latitude || null),
      lon: hospital.coordinates ? hospital.coordinates.lon : (hospital.longitude || null),
    };

    const updated = await emergencyRepository.updateStatus(
      id,
      EMERGENCY_STATUS.HOSPITAL_SELECTED,
      { hospital: hospitalSnapshot }
    );

    broadcastEmergencyStatusUpdated(updated);

    await auditLogRepository.create({
      userId: user ? user.id : 'GUEST',
      userName: user ? user.fullName : emergency.callerName,
      role: user ? user.role : 'GUEST',
      action: 'SELECT_HOSPITAL',
      resourceType: 'EMERGENCY',
      resourceId: id,
      details: `Destination hospital '${hospital.name}' selected`,
      ipAddress,
    });

    const serialized = serializeEmergencyForCaller(updated, user, hasGuestAccess);

    return {
      ...serialized,
      is_prototype_request: true,
      disclaimer: PROTOTYPE_DISCLAIMER,
    };
  }

  /**
   * Request and assign an ambulance
   */
  async requestAmbulance(id, ambulanceType = 'ALS', user = null, guestToken = null, ipAddress = '127.0.0.1') {
    const emergency = await emergencyRepository.findById(id);
    if (!emergency) {
      throw { statusCode: 404, message: `Emergency '${id}' not found.` };
    }

    let isAuthorized = false;
    let hasGuestAccess = false;
    if (guestToken) {
      try {
        const decoded = verifyGuestEmergencyToken(guestToken);
        if (decoded.emergencyId === emergency.id || decoded.ticketNumber === emergency.ticketNumber) {
          isAuthorized = true;
          hasGuestAccess = true;
        }
      } catch (err) {}
    }

    if (user) {
      if (['SUPER_ADMIN', 'HOSPITAL_ADMIN', 'DOCTOR', 'AMBULANCE_OPERATOR'].includes(user.role)) {
        isAuthorized = true;
      } else if (user.role === 'USER' && emergency.userId === user.id) {
        isAuthorized = true;
      }
    } else if (!guestToken && emergency.userId === null) {
      isAuthorized = true;
      hasGuestAccess = true;
    }

    if (!isAuthorized) {
      if (!user && !guestToken) {
        throw { statusCode: 401, message: 'Authentication or valid guest access token is required.' };
      }
      throw {
        statusCode: 403,
        message: 'Forbidden: You are not authorized to request an ambulance for this emergency incident.',
      };
    }

    const validStates = [
      EMERGENCY_STATUS.INITIATED,
      EMERGENCY_STATUS.HOSPITAL_SELECTED,
      EMERGENCY_STATUS.AMBULANCE_REQUESTED,
    ];
    if (!validStates.includes(emergency.status)) {
      throw {
        statusCode: 400,
        message: `Cannot request ambulance for an emergency with status '${emergency.status}'.`,
      };
    }

    // Find available ambulance
    const hospitalId = emergency.hospital?.id || null;
    let available = await ambulanceRepository.findAvailable(ambulanceType, hospitalId);
    if (!available || available.length === 0) {
      available = await ambulanceRepository.findAvailable(null, hospitalId);
    }
    if (!available || available.length === 0) {
      available = await ambulanceRepository.findAvailable(ambulanceType);
    }
    if (!available || available.length === 0) {
      available = await ambulanceRepository.findAvailable();
    }

    if (!available || available.length === 0) {
      throw { statusCode: 503, message: 'No ambulances currently available in the fleet.' };
    }

    const assignedAmb = available[0];

    // Atomically claim ambulance
    const claimResult = await ambulanceRepository.claimForDispatch(assignedAmb.id, emergency.id);
    if (!claimResult.success) {
      throw {
        statusCode: 409,
        message: 'Ambulance is unavailable or already assigned to another incident.',
      };
    }

    try {
      const ambulanceSnapshot = {
        id: assignedAmb.id,
        vehicleNumber: assignedAmb.vehicleNumber,
        publicLabel: assignedAmb.publicLabel || 'Assigned Emergency Ambulance',
        type: assignedAmb.ambulanceType,
        ambulanceType: assignedAmb.ambulanceType,
        driverName: assignedAmb.driverName,
        driverPhone: assignedAmb.driverPhone,
        trackingMode: 'SIMULATED_DEMO_TRACKING',
        etaMinutes: 8,
      };

      const updated = await emergencyRepository.updateStatus(
        id,
        EMERGENCY_STATUS.AMBULANCE_REQUESTED,
        { ambulance: ambulanceSnapshot }
      );

      // Emit event directly to ambulance driver room
      emitSocketEvent(`ambulance_${assignedAmb.id}`, 'mission_assigned', {
        emergencyId: emergency.id,
        ticketNumber: emergency.ticketNumber,
        pickupLocation: emergency.location,
        hospital: emergency.hospital,
      });

      broadcastEmergencyStatusUpdated(updated);

      await auditLogRepository.create({
        userId: user ? user.id : 'GUEST',
        userName: user ? user.fullName : emergency.callerName,
        role: user ? user.role : 'GUEST',
        action: 'AMBULANCE_REQUESTED',
        resourceType: 'EMERGENCY',
        resourceId: id,
        details: `Ambulance unit ${assignedAmb.id} requested for incident ${emergency.ticketNumber}`,
        ipAddress,
      });

      const serialized = serializeEmergencyForCaller(updated, user, hasGuestAccess);

      return {
        ...serialized,
        is_prototype_request: true,
        disclaimer: PROTOTYPE_DISCLAIMER,
      };
    } catch (err) {
      await ambulanceRepository.rollbackDispatch(assignedAmb.id, emergency.id);
      throw err;
    }
  }

  /**
   * Cancel an emergency
   */
  async cancelEmergency(id, reason = 'Cancelled by user / caller', user = null, guestToken = null, ipAddress = '127.0.0.1') {
    const emergency = await emergencyRepository.findById(id);
    if (!emergency) {
      throw { statusCode: 404, message: `Emergency '${id}' not found.` };
    }

    let isAuthorized = false;
    let hasGuestAccess = false;
    if (guestToken) {
      try {
        const decoded = verifyGuestEmergencyToken(guestToken);
        if (decoded.emergencyId === emergency.id || decoded.ticketNumber === emergency.ticketNumber) {
          isAuthorized = true;
          hasGuestAccess = true;
        }
      } catch (err) {}
    }

    if (user) {
      if (user.role === 'SUPER_ADMIN') {
        isAuthorized = true;
      } else if (emergency.userId === user.id) {
        isAuthorized = true;
      }
    } else if (!guestToken && emergency.userId === null) {
      isAuthorized = true;
      hasGuestAccess = true;
    }

    if (!isAuthorized) {
      if (!user && !guestToken) {
        throw { statusCode: 401, message: 'Authentication or valid guest access token is required.' };
      }
      throw {
        statusCode: 403,
        message: 'Forbidden: Only the emergency incident requester or Super Admin can cancel an emergency.',
      };
    }

    if (
      emergency.status === EMERGENCY_STATUS.COMPLETED ||
      emergency.status === EMERGENCY_STATUS.CANCELLED
    ) {
      throw {
        statusCode: 400,
        message: `Cannot cancel an emergency that is already ${emergency.status}.`,
      };
    }

    // If an ambulance was assigned, release it back to AVAILABLE
    if (emergency.ambulance?.id) {
      await ambulanceRepository.rollbackDispatch(emergency.ambulance.id, emergency.id);
      await ambulanceRepository.updateStatus(emergency.ambulance.id, 'AVAILABLE', {
        assignedEmergencyId: null,
        pickupLocation: null,
        destinationHospital: null,
        routeWaypoints: [],
      });
    }

    const updated = await emergencyRepository.updateStatus(
      id,
      EMERGENCY_STATUS.CANCELLED,
      { cancellationReason: reason }
    );

    broadcastEmergencyStatusUpdated(updated);

    await auditLogRepository.create({
      userId: user ? user.id : 'GUEST',
      userName: user ? user.fullName : emergency.callerName,
      role: user ? user.role : 'GUEST',
      action: 'CANCEL_EMERGENCY',
      resourceType: 'EMERGENCY',
      resourceId: id,
      details: `Emergency ticket ${emergency.ticketNumber} cancelled. Reason: ${reason}`,
      ipAddress,
    });

    const serialized = serializeEmergencyForCaller(updated, user, hasGuestAccess);

    return {
      ...serialized,
      is_prototype_request: true,
      disclaimer: PROTOTYPE_DISCLAIMER,
    };
  }

  /**
   * List emergencies with role-based scoping and filters
   */
  async listEmergencies(filters = {}, user = null) {
    if (!user) {
      return [];
    }

    let emergencies = [];
    if (user.role === 'USER') {
      emergencies = await emergencyRepository.getAll({ ...filters, userId: user.id });
      return emergencies.map((e) => serializeUserEmergency(e));
    } else if (user.role === 'HOSPITAL_ADMIN') {
      emergencies = await emergencyRepository.getAll({ ...filters, hospitalId: user.hospitalId });
      return emergencies.map((e) => serializeHospitalAdminEmergency(e));
    } else if (user.role === 'AMBULANCE_OPERATOR') {
      emergencies = await emergencyRepository.getAll({ ...filters, ambulanceId: user.ambulanceId });
      return emergencies.map((e) => serializeAmbulanceOperatorEmergency(e));
    } else if (user.role === 'DOCTOR') {
      emergencies = await emergencyRepository.getAll(filters);
      const assigned = emergencies.filter(
        (e) =>
          (e.doctor && e.doctor.id === user.doctorId) ||
          (e.hospital && e.hospital.id === user.hospitalId)
      );
      return assigned.map((e) => serializeDoctorEmergency(e));
    } else if (user.role === 'SUPER_ADMIN') {
      emergencies = await emergencyRepository.getAll(filters);
      return emergencies.map((e) => serializeSuperAdminEmergency(e));
    }

    return [];
  }
}

const emergencyService = new EmergencyService();
module.exports = emergencyService;
