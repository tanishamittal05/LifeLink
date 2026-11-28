/**
 * LifeLink - Real-Time Socket Context & State Management
 * Provides centralized real-time connection state, room lifecycle management,
 * and automatic synchronization with authentication identity.
 */

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import socketService, { getSocket } from '../services/socket';
import { clearGuestAccessToken } from '../services/api';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [socketId, setSocketId] = useState(null);
  const [transport, setTransport] = useState('none');
  const [connectionError, setConnectionError] = useState(null);

  const socketRef = useRef(null);

  useEffect(() => {
    const socketInstance = getSocket();
    socketRef.current = socketInstance;

    const handleConnect = () => {
      setIsConnected(true);
      setSocketId(socketInstance.id);
      setTransport(socketInstance.io?.engine?.transport?.name || 'websocket');
      setConnectionError(null);
    };

    const handleDisconnect = (reason) => {
      setIsConnected(false);
      setSocketId(null);
      setTransport('none');
      if (reason === 'io server disconnect') {
        socketService.connectSocket();
      }
    };

    const handleConnectError = (err) => {
      setIsConnected(false);
      setConnectionError(err.message || 'Socket connection failed');
    };

    // Attach core listeners
    socketInstance.on('connect', handleConnect);
    socketInstance.on('disconnect', handleDisconnect);
    socketInstance.on('connect_error', handleConnectError);

    // Initial connection attempt with current auth state
    socketService.connectSocket();

    return () => {
      socketInstance.off('connect', handleConnect);
      socketInstance.off('disconnect', handleDisconnect);
      socketInstance.off('connect_error', handleConnectError);
      socketService.disconnectSocket();
    };
  }, []);

  // When user identity or auth state changes (login, logout, persona switch),
  // disconnect old session to drop prior room memberships and trigger fresh handshake
  useEffect(() => {
    if (socketRef.current) {
      if (import.meta.env.DEV) {
        console.log(`[SocketContext] Auth identity updated (${user?.role || 'GUEST'}), refreshing socket connection...`);
      }
      socketService.reconnectSocketWithAuth();
    }
  }, [user?.id, user?.role, isAuthenticated]);

  const joinEmergency = useCallback((ticketNumber, guestAccessToken = null) => {
    socketService.joinEmergencyRoom(ticketNumber, guestAccessToken);
  }, []);

  const leaveEmergency = useCallback((ticketNumber) => {
    socketService.leaveEmergencyRoom(ticketNumber);
  }, []);

  const clearGuestSession = useCallback((ticketNumber = null) => {
    if (ticketNumber) {
      socketService.leaveEmergencyRoom(ticketNumber);
    }
    clearGuestAccessToken();
    // Refresh socket handshake to purge guestAccessToken claim
    socketService.reconnectSocketWithAuth();
  }, []);

  const joinHospital = useCallback((hospitalId) => {
    socketService.joinHospitalRoom(hospitalId);
  }, []);

  const leaveHospital = useCallback((hospitalId) => {
    socketService.leaveHospitalRoom(hospitalId);
  }, []);

  const joinAmbulance = useCallback((ambulanceId) => {
    socketService.joinAmbulanceRoom(ambulanceId);
  }, []);

  const leaveAmbulance = useCallback((ambulanceId) => {
    socketService.leaveAmbulanceRoom(ambulanceId);
  }, []);

  const joinAdminFeed = useCallback(() => {
    socketService.joinAdminFeed();
  }, []);

  const leaveAdminFeed = useCallback(() => {
    socketService.leaveAdminFeed();
  }, []);

  const value = {
    socket: socketRef.current,
    isConnected,
    socketId,
    transport,
    connectionError,
    connect: socketService.connectSocket,
    reconnect: socketService.reconnectSocketWithAuth,
    disconnect: socketService.disconnectSocket,
    joinEmergency,
    leaveEmergency,
    clearGuestSession,
    joinHospital,
    leaveHospital,
    joinAmbulance,
    leaveAmbulance,
    joinAdminFeed,
    leaveAdminFeed,
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

/**
 * useSocketEvent Hook
 * Convenience hook that binds an event listener and automatically cleans it up on unmount
 */
export const useSocketEvent = (eventName, handler) => {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!eventName) return;

    const socketInstance = getSocket();

    const eventListener = (...args) => {
      if (handlerRef.current) {
        handlerRef.current(...args);
      }
    };

    socketInstance.on(eventName, eventListener);

    return () => {
      socketInstance.off(eventName, eventListener);
    };
  }, [eventName]);
};

export default SocketContext;
