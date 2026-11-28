/**
 * LifeLink - Centralized Socket.IO Client
 * Manages singleton WebSocket connection, authentication handshake,
 * reconnection lifecycle, and room subscription helpers.
 */

import { io } from 'socket.io-client';
import { getAuthToken, getGuestAccessToken } from './api';

let socket = null;
const listeners = new Map();

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.VITE_API_BASE_URL
    ? import.meta.env.VITE_API_BASE_URL.replace(/\/api\/v1\/?$/, '')
    : 'http://localhost:5000');

/**
 * Build dynamic authentication handshake object
 */
const buildAuthPayload = (customAuth = {}) => {
  const token = customAuth.token !== undefined ? customAuth.token : getAuthToken();
  const guestToken =
    customAuth.guestAccessToken !== undefined
      ? customAuth.guestAccessToken
      : getGuestAccessToken();

  return {
    token: token || null,
    guestAccessToken: guestToken || null,
  };
};

/**
 * Initialize or retrieve singleton Socket instance
 */
export const getSocket = () => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: false,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
      auth: (cb) => {
        cb(buildAuthPayload());
      },
    });

    // Internal monitoring
    socket.on('connect', () => {
      if (import.meta.env.DEV) {
        console.log(`[LifeLink Socket] Connected: ${socket.id} (${socket.io.engine.transport.name})`);
      }
    });

    socket.on('disconnect', (reason) => {
      if (import.meta.env.DEV) {
        console.log(`[LifeLink Socket] Disconnected: ${reason}`);
      }
    });

    socket.on('connect_error', (err) => {
      if (import.meta.env.DEV) {
        console.warn(`[LifeLink Socket] Connection error: ${err.message}`);
      }
    });
  }

  return socket;
};

/**
 * Connect socket with current or updated credentials
 */
export const connectSocket = (customAuth = null) => {
  const instance = getSocket();

  if (customAuth) {
    const newAuth = buildAuthPayload(customAuth);
    instance.auth = (cb) => cb(newAuth);
  }

  if (!instance.connected) {
    instance.connect();
  }

  return instance;
};

/**
 * Reconnect socket forcing a fresh handshake with updated credentials.
 * Disconnecting drops all server-side room subscriptions tied to the previous identity,
 * and connecting triggers a fresh connection handshake with the new credentials.
 */
export const reconnectSocketWithAuth = (customAuth = null) => {
  const instance = getSocket();
  const newAuth = buildAuthPayload(customAuth || {});

  instance.auth = (cb) => cb(newAuth);

  if (instance.connected) {
    instance.disconnect();
    instance.connect();
  } else {
    instance.connect();
  }

  return instance;
};

/**
 * Disconnect and release socket resources
 */
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
  }
};

/**
 * Check active connection state
 */
export const isSocketConnected = () => {
  return socket ? socket.connected : false;
};

/**
 * Subscribe to specific event with automatic cleanup function returned
 */
export const subscribeToEvent = (eventName, callback) => {
  const instance = getSocket();
  instance.on(eventName, callback);

  return () => {
    instance.off(eventName, callback);
  };
};

/**
 * =========================================================================
 * Room Management Helpers (Strictly Aligned with Backend RBAC Contracts)
 * =========================================================================
 */

/**
 * Join canonical emergency room: emergency_${ticketNumber}
 * Accessible by incident owner, verified guest with token, or Super Admin
 */
export const joinEmergencyRoom = (ticketNumber, guestAccessToken = null) => {
  const instance = connectSocket();
  const payload = { ticketNumber };

  const effectiveGuestToken = guestAccessToken || getGuestAccessToken();
  if (effectiveGuestToken) {
    payload.guestAccessToken = effectiveGuestToken;
  }

  instance.emit('join_emergency', payload);
};

export const leaveEmergencyRoom = (ticketNumber) => {
  if (socket && socket.connected) {
    socket.emit('leave_emergency', { ticketNumber });
  }
};

/**
 * Join hospital operations room: hospital_${hospitalId}
 * Accessible by verified hospital admin, affiliated physician, or Super Admin
 */
export const joinHospitalRoom = (hospitalId) => {
  const instance = connectSocket();
  instance.emit('join_hospital', { hospitalId });
};

export const leaveHospitalRoom = (hospitalId) => {
  if (socket && socket.connected) {
    socket.emit('leave_hospital', { hospitalId });
  }
};

/**
 * Join ambulance mission room: ambulance_${ambulanceId}
 * Accessible by assigned ambulance crew, fleet hospital admin, or Super Admin
 */
export const joinAmbulanceRoom = (ambulanceId) => {
  const instance = connectSocket();
  instance.emit('join_ambulance', { ambulanceId });
};

export const leaveAmbulanceRoom = (ambulanceId) => {
  if (socket && socket.connected) {
    socket.emit('leave_ambulance', { ambulanceId });
  }
};

/**
 * Join platform administrative alert feed: admin_feed
 * Strictly accessible by verified Super Admin
 */
export const joinAdminFeed = () => {
  const instance = connectSocket();
  instance.emit('join_admin_feed');
};

export const leaveAdminFeed = () => {
  if (socket && socket.connected) {
    socket.emit('leave_admin_feed');
  }
};

export default {
  getSocket,
  connectSocket,
  reconnectSocketWithAuth,
  disconnectSocket,
  isSocketConnected,
  subscribeToEvent,
  joinEmergencyRoom,
  leaveEmergencyRoom,
  joinHospitalRoom,
  leaveHospitalRoom,
  joinAmbulanceRoom,
  leaveAmbulanceRoom,
  joinAdminFeed,
  leaveAdminFeed,
};
