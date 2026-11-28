/**
 * LifeLink - Socket.IO Security & RBAC Room Authorization Tests
 * Validates handshake token verification, revocation checks, and strict
 * role-based authorization for emergency, hospital, ambulance, and admin rooms.
 */

const http = require('http');
const ioClient = require('socket.io-client');
const jwt = require('jsonwebtoken');
const config = require('../src/config/env');
const { initSocket, getIO } = require('../src/socket/socketManager');
const { store } = require('../src/repositories/inMemoryStore');
const tokenRevocationRepository = require('../src/repositories/tokenRevocationRepository');
const emergencyRepository = require('../src/repositories/emergencyRepository');
const ambulanceRepository = require('../src/repositories/ambulanceRepository');
const { generateGuestEmergencyToken } = require('../src/utils/tokenUtils');
const { ROLES } = require('../src/constants/roles');

describe('LifeLink Socket.IO Security & RBAC Room Tests', () => {
  let server;
  let port;
  let activeClients = [];

  const createClient = (token = null) => {
    const client = ioClient(`http://localhost:${port}`, {
      transports: ['websocket'],
      auth: token ? { token } : {},
      forceNew: true,
      reconnection: false,
    });
    activeClients.push(client);
    return client;
  };

  const waitForEvent = (socket, eventName, timeoutMs = 2000) => {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Timeout waiting for event: ${eventName}`));
      }, timeoutMs);

      socket.once(eventName, (data) => {
        clearTimeout(timer);
        resolve(data);
      });
    });
  };

  const generateToken = (payload) => {
    return jwt.sign(payload, config.jwtSecret, { expiresIn: '1h' });
  };

  beforeAll((done) => {
    server = http.createServer();
    initSocket(server);
    server.listen(0, () => {
      port = server.address().port;
      done();
    });
  });

  afterAll((done) => {
    for (const client of activeClients) {
      if (client.connected) {
        client.disconnect();
      }
    }
    const io = getIO();
    if (io) {
      io.close(() => {
        if (server.listening) {
          server.close(done);
        } else {
          done();
        }
      });
    } else if (server.listening) {
      server.close(done);
    } else {
      done();
    }
  });

  beforeEach(() => {
    store.reset();
  });

  afterEach(() => {
    for (const client of activeClients) {
      if (client.connected) {
        client.disconnect();
      }
    }
    activeClients = [];
  });

  describe('1. Handshake Authentication & Token Revocation', () => {
    it('allows guest connection with null token', async () => {
      const client = createClient();
      await waitForEvent(client, 'connect');
      expect(client.connected).toBe(true);
    });

    it('allows authenticated connection with valid JWT', async () => {
      const token = generateToken({ id: 'usr-001', role: ROLES.USER });
      const client = createClient(token);
      await waitForEvent(client, 'connect');
      expect(client.connected).toBe(true);
    });

    it('rejects connection when JWT token has been revoked', async () => {
      const token = generateToken({ id: 'usr-001', role: ROLES.USER });
      await tokenRevocationRepository.revoke(token, 3600);

      const client = createClient(token);
      const error = await waitForEvent(client, 'connect_error');
      expect(error.message).toContain('Authentication failed: Token is revoked.');
      expect(client.connected).toBe(false);
    });

    it('rejects connection when JWT token is invalid/corrupt', async () => {
      const client = createClient('corrupt-jwt-token-xyz');
      const error = await waitForEvent(client, 'connect_error');
      expect(error.message).toContain('Authentication failed');
      expect(client.connected).toBe(false);
    });
  });

  describe('2. Emergency Tracking Room Authorization (join_emergency)', () => {
    it('allows registered user to join their own emergency room', async () => {
      const emergency = await emergencyRepository.create({
        userId: 'usr-001',
        ticketNumber: 'TKT-OWNER-TEST',
        type: 'CARDIAC',
        severity: 'CRITICAL',
      });

      const token = generateToken({ id: 'usr-001', role: ROLES.USER });
      const client = createClient(token);
      await waitForEvent(client, 'connect');

      client.emit('join_emergency', { emergencyId: emergency.id });
      const response = await waitForEvent(client, 'room_joined');
      expect(response.room).toBe(`emergency_${emergency.ticketNumber}`);
      expect(response.ticketNumber).toBe(emergency.ticketNumber);
    });

    it('rejects registered user attempting to join another user\'s emergency room', async () => {
      const emergency = await emergencyRepository.create({
        userId: 'usr-001',
        ticketNumber: 'TKT-VICTIM-1',
        type: 'TRAUMA',
        severity: 'CRITICAL',
      });

      // User 2 tries to listen in
      const token = generateToken({ id: 'usr-002', role: ROLES.USER });
      const client = createClient(token);
      await waitForEvent(client, 'connect');

      client.emit('join_emergency', { emergencyId: emergency.id });
      const err = await waitForEvent(client, 'error');
      expect(err.code).toBe('FORBIDDEN');
      expect(err.message).toContain('Forbidden');
    });

    it('rejects anonymous guest attempting to join emergency room using only ticketNumber (no guest token)', async () => {
      const emergency = await emergencyRepository.create({
        userId: null,
        ticketNumber: 'TKT-ANON-TICKET-ONLY',
        type: 'GENERAL_EMERGENCY',
        severity: 'CRITICAL',
      });

      const client = createClient();
      await waitForEvent(client, 'connect');

      const errPromise = waitForEvent(client, 'error');
      client.emit('join_emergency', { ticketNumber: emergency.ticketNumber });
      const err = await errPromise;
      expect(err.code).toBe('UNAUTHORIZED');
      expect(err.message).toContain('Guest access token is required');
    });

    it('allows anonymous guest with valid guestAccessToken to join the emergency room', async () => {
      const emergency = await emergencyRepository.create({
        userId: null,
        ticketNumber: 'TKT-ANON-VALID-TOKEN',
        type: 'GENERAL_EMERGENCY',
        severity: 'CRITICAL',
      });
      const guestAccessToken = generateGuestEmergencyToken(emergency);

      const client = createClient();
      await waitForEvent(client, 'connect');

      const joinedPromise = waitForEvent(client, 'room_joined');
      client.emit('join_emergency', {
        emergencyId: emergency.id,
        ticketNumber: emergency.ticketNumber,
        guestAccessToken,
      });
      const response = await joinedPromise;
      expect(response.room).toBe(`emergency_${emergency.ticketNumber}`);
      expect(response.ticketNumber).toBe(emergency.ticketNumber);
    });

    it('rejects anonymous guest attempting to join with an invalid or tampered guestAccessToken', async () => {
      const emergency = await emergencyRepository.create({
        userId: null,
        ticketNumber: 'TKT-ANON-INVALID-TOKEN',
        type: 'GENERAL_EMERGENCY',
        severity: 'CRITICAL',
      });

      const client = createClient();
      await waitForEvent(client, 'connect');

      const errPromise = waitForEvent(client, 'error');
      client.emit('join_emergency', {
        emergencyId: emergency.id,
        guestAccessToken: 'invalid-tampered-token-12345',
      });
      const err = await errPromise;
      expect(err.code).toBe('INVALID_TOKEN');
      expect(err.message).toContain('Forbidden: Invalid guest access token');
    });

    it('rejects anonymous guest attempting to join with an expired guestAccessToken', async () => {
      const emergency = await emergencyRepository.create({
        userId: null,
        ticketNumber: 'TKT-ANON-EXPIRED',
        type: 'GENERAL_EMERGENCY',
        severity: 'CRITICAL',
      });
      // Generate a token explicitly expired 30 seconds ago
      const expiredToken = jwt.sign(
        {
          type: 'GUEST_EMERGENCY_ACCESS',
          emergencyId: emergency.id,
          ticketNumber: emergency.ticketNumber,
          role: 'GUEST_CALLER',
          exp: Math.floor(Date.now() / 1000) - 30,
        },
        config.jwtSecret
      );

      const client = createClient();
      await waitForEvent(client, 'connect');

      const errPromise = waitForEvent(client, 'error');
      client.emit('join_emergency', {
        emergencyId: emergency.id,
        guestAccessToken: expiredToken,
      });
      const err = await errPromise;
      expect(err.code).toBe('TOKEN_EXPIRED');
      expect(err.message).toContain('Forbidden: Guest access token has expired');
    });

    it('rejects anonymous guest attempting to use a guestAccessToken for Emergency A to access Emergency B', async () => {
      const emergencyA = await emergencyRepository.create({
        id: 'emg-incident-a',
        userId: null,
        ticketNumber: 'TKT-INCIDENT-A',
        type: 'CARDIAC',
        severity: 'CRITICAL',
      });
      const emergencyB = await emergencyRepository.create({
        id: 'emg-incident-b',
        userId: null,
        ticketNumber: 'TKT-INCIDENT-B',
        type: 'TRAUMA',
        severity: 'HIGH',
      });

      const tokenForA = generateGuestEmergencyToken(emergencyA);

      const client = createClient();
      await waitForEvent(client, 'connect');

      const errPromise = waitForEvent(client, 'error');
      client.emit('join_emergency', {
        emergencyId: emergencyB.id,
        guestAccessToken: tokenForA,
      });
      const err = await errPromise;
      expect(err.code).toBe('FORBIDDEN');
      expect(err.message).toContain('Forbidden: Guest access token is not authorized for this emergency incident');
    });

    it('allows anonymous guest connecting with guestAccessToken in handshake auth to join emergency', async () => {
      const emergency = await emergencyRepository.create({
        userId: null,
        ticketNumber: 'TKT-ANON-HANDSHAKE-AUTH',
        type: 'GENERAL_EMERGENCY',
        severity: 'CRITICAL',
      });
      const guestAccessToken = generateGuestEmergencyToken(emergency);

      const client = createClient(guestAccessToken);
      await waitForEvent(client, 'connect');

      const joinedPromise = waitForEvent(client, 'room_joined');
      client.emit('join_emergency', { emergencyId: emergency.id });
      const response = await joinedPromise;
      expect(response.room).toBe(`emergency_${emergency.ticketNumber}`);
    });

    it('rejects operational hospital admin from joining requester emergency room directly', async () => {
      const emergency = await emergencyRepository.create({
        userId: 'usr-001',
        ticketNumber: 'TKT-STAFF-EXCLUSION',
        type: 'CARDIAC',
        severity: 'CRITICAL',
      });

      const token = generateToken({
        id: 'usr-hosp-a',
        role: ROLES.HOSPITAL_ADMIN,
        hospitalId: 'hosp-001',
      });
      const client = createClient(token);
      await waitForEvent(client, 'connect');

      client.emit('join_emergency', { emergencyId: emergency.id });
      const err = await waitForEvent(client, 'error');
      expect(err.code).toBe('FORBIDDEN');
      expect(err.message).toContain('Operational staff must receive updates through hospital, doctor, or ambulance rooms');
    });

    it('allows SUPER_ADMIN to join any emergency room', async () => {
      const emergency = await emergencyRepository.create({
        userId: 'usr-001',
        ticketNumber: 'TKT-USER-ADMIN-TEST',
        type: 'RESPIRATORY',
        severity: 'HIGH',
      });

      const adminToken = generateToken({ id: 'usr-admin', role: ROLES.SUPER_ADMIN });
      const client = createClient(adminToken);
      await waitForEvent(client, 'connect');

      client.emit('join_emergency', { emergencyId: emergency.id });
      const response = await waitForEvent(client, 'room_joined');
      expect(response.room).toBe(`emergency_${emergency.ticketNumber}`);
    });
  });

  describe('3. Hospital Operations Room Authorization (join_hospital)', () => {
    it('rejects unauthenticated guest trying to join hospital room', async () => {
      const client = createClient();
      await waitForEvent(client, 'connect');

      client.emit('join_hospital', { hospitalId: 'hosp-001' });
      const err = await waitForEvent(client, 'error');
      expect(err.code).toBe('UNAUTHORIZED');
    });

    it('rejects hospital admin from hospital B joining hospital A room', async () => {
      const token = generateToken({
        id: 'usr-hosp-b',
        role: ROLES.HOSPITAL_ADMIN,
        hospitalId: 'hosp-002',
      });
      const client = createClient(token);
      await waitForEvent(client, 'connect');

      client.emit('join_hospital', { hospitalId: 'hosp-001' });
      const err = await waitForEvent(client, 'error');
      expect(err.code).toBe('FORBIDDEN');
    });

    it('allows hospital admin from hospital A to join hospital A room', async () => {
      const token = generateToken({
        id: 'usr-hosp-a',
        role: ROLES.HOSPITAL_ADMIN,
        hospitalId: 'hosp-001',
      });
      const client = createClient(token);
      await waitForEvent(client, 'connect');

      client.emit('join_hospital', { hospitalId: 'hosp-001' });
      const res = await waitForEvent(client, 'room_joined');
      expect(res.room).toBe('hospital_hosp-001');
    });

    it('allows SUPER_ADMIN to join any hospital room', async () => {
      const token = generateToken({ id: 'usr-admin', role: ROLES.SUPER_ADMIN });
      const client = createClient(token);
      await waitForEvent(client, 'connect');

      client.emit('join_hospital', { hospitalId: 'hosp-001' });
      const res = await waitForEvent(client, 'room_joined');
      expect(res.room).toBe('hospital_hosp-001');
    });
  });

  describe('4. Ambulance Dispatch Room Authorization (join_ambulance)', () => {
    it('rejects unauthenticated guest trying to join ambulance room', async () => {
      const client = createClient();
      await waitForEvent(client, 'connect');

      client.emit('join_ambulance', { ambulanceId: 'amb-001' });
      const err = await waitForEvent(client, 'error');
      expect(err.code).toBe('UNAUTHORIZED');
    });

    it('rejects ambulance operator A trying to join ambulance B telemetry room', async () => {
      const token = generateToken({
        id: 'usr-driver-2',
        role: ROLES.AMBULANCE_OPERATOR,
        ambulanceId: 'amb-002',
      });
      const client = createClient(token);
      await waitForEvent(client, 'connect');

      client.emit('join_ambulance', { ambulanceId: 'amb-001' });
      const err = await waitForEvent(client, 'error');
      expect(err.code).toBe('FORBIDDEN');
    });

    it('allows assigned ambulance operator to join their own ambulance room', async () => {
      const token = generateToken({
        id: 'usr-driver-1',
        role: ROLES.AMBULANCE_OPERATOR,
        ambulanceId: 'amb-001',
      });
      const client = createClient(token);
      await waitForEvent(client, 'connect');

      client.emit('join_ambulance', { ambulanceId: 'amb-001' });
      const res = await waitForEvent(client, 'room_joined');
      expect(res.room).toBe('ambulance_amb-001');
    });

    it('allows ambulance\'s hospital admin to join that ambulance room', async () => {
      const amb = await ambulanceRepository.findById('amb-001');
      const token = generateToken({
        id: 'usr-hosp-admin',
        role: ROLES.HOSPITAL_ADMIN,
        hospitalId: amb.hospitalId,
      });
      const client = createClient(token);
      await waitForEvent(client, 'connect');

      client.emit('join_ambulance', { ambulanceId: 'amb-001' });
      const res = await waitForEvent(client, 'room_joined');
      expect(res.room).toBe('ambulance_amb-001');
    });
  });

  describe('5. Global Platform Admin Feed (join_admin_feed)', () => {
    it('rejects non-super-admin user from joining admin_feed', async () => {
      const token = generateToken({ id: 'usr-reg', role: ROLES.USER });
      const client = createClient(token);
      await waitForEvent(client, 'connect');

      client.emit('join_admin_feed');
      const err = await waitForEvent(client, 'error');
      expect(err.code).toBe('FORBIDDEN');
    });

    it('rejects hospital admin from joining admin_feed', async () => {
      const token = generateToken({
        id: 'usr-hosp',
        role: ROLES.HOSPITAL_ADMIN,
        hospitalId: 'hosp-001',
      });
      const client = createClient(token);
      await waitForEvent(client, 'connect');

      client.emit('join_admin_feed');
      const err = await waitForEvent(client, 'error');
      expect(err.code).toBe('FORBIDDEN');
    });

    it('allows SUPER_ADMIN to join admin_feed', async () => {
      const token = generateToken({ id: 'usr-admin', role: ROLES.SUPER_ADMIN });
      const client = createClient(token);
      await waitForEvent(client, 'connect');

      client.emit('join_admin_feed');
      const res = await waitForEvent(client, 'room_joined');
      expect(res.room).toBe('admin_feed');
    });
  });
});
