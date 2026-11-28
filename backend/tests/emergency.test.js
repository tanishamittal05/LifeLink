/**
 * LifeLink - Emergency SOS Test Suite (Module 2)
 */

const request = require('supertest');
const app = require('../src/app');
const { store } = require('../src/repositories/inMemoryStore');

describe('Module 2: Emergency SOS & Incident Management Tests', () => {
  beforeEach(() => {
    store.reset();
  });

  describe('POST /api/v1/emergencies (Zero-Registration Public SOS)', () => {
    it('creates an emergency without any registration or JWT header', async () => {
      const res = await request(app)
        .post('/api/v1/emergencies')
        .send({
          callerPhone: '+91-98765-11223',
          callerName: 'Anonymous Bystander',
          categoryId: 'cardiac',
          location: {
            address: 'Connaught Place Outer Circle, New Delhi',
            lat: 28.6328,
            lon: 77.2197,
            acquisitionMode: 'BROWSER_GPS',
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.ticketNumber).toMatch(/^EMG-\d+-\d+$/);
      expect(res.body.data.guestAccessToken).toBeDefined();
      expect(typeof res.body.data.guestAccessToken).toBe('string');
      expect(res.body.data.status).toBe('INITIATED');
      expect(res.body.data.is_prototype_request).toBe(true);
      expect(res.body.data.disclaimer).toContain('academic capstone prototype');
      expect(res.body.data.userId).toBeNull();
    });

    it('creates an emergency when GPS is denied, preserving null coordinates and landmark mode', async () => {
      const res = await request(app)
        .post('/api/v1/emergencies')
        .send({
          callerPhone: '+91-98100-55443',
          callerName: 'Citizen with No GPS',
          categoryId: 'trauma',
          location: {
            address: 'Near AIIMS Metro Station Gate 2',
            lat: null, // GPS denied
            lon: null,
            acquisitionMode: 'LANDMARK_TEXT',
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.data.ticketNumber).toBeDefined();
      // Must NOT silently assign arbitrary coordinates!
      expect(res.body.data.location.lat).toBeNull();
      expect(res.body.data.location.lon).toBeNull();
      expect(res.body.data.location.hasCoordinates).toBe(false);
      expect(res.body.data.location.isLocationConfirmed).toBe(false);
      expect(res.body.data.location.acquisitionMode).toBe('LANDMARK_TEXT');
      expect(res.body.data.location.address).toBe('Near AIIMS Metro Station Gate 2');
    });

    it('creates an emergency with explicitly UNKNOWN location when no location data is provided', async () => {
      const res = await request(app)
        .post('/api/v1/emergencies')
        .send({
          callerPhone: '+91-98100-99999',
          callerName: 'Bystander with Missing Location',
          categoryId: 'other',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.location.lat).toBeNull();
      expect(res.body.data.location.lon).toBeNull();
      expect(res.body.data.location.hasCoordinates).toBe(false);
      expect(res.body.data.location.isLocationConfirmed).toBe(false);
      expect(res.body.data.location.acquisitionMode).toBe('UNKNOWN');
      expect(res.body.data.location.address).toContain('Location unknown');
    });

    it('creates an emergency with confirmed MANUAL_MAP_PIN coordinates when user selects on map', async () => {
      const res = await request(app)
        .post('/api/v1/emergencies')
        .send({
          callerPhone: '+91-98100-88888',
          callerName: 'Map Pin User',
          categoryId: 'cardiac',
          location: {
            lat: 28.5420,
            lon: 77.2880,
            address: 'Jasola Vihar Metro',
            acquisitionMode: 'MANUAL_MAP_PIN',
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.data.location.lat).toBe(28.5420);
      expect(res.body.data.location.lon).toBe(77.2880);
      expect(res.body.data.location.hasCoordinates).toBe(true);
      expect(res.body.data.location.isLocationConfirmed).toBe(true);
      expect(res.body.data.location.acquisitionMode).toBe('MANUAL_MAP_PIN');
    });

    it('attaches authenticated userId if Bearer token is provided', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'citizen.rohan@lifelink.org',
          password: 'LifeLink@2026!',
        });
      const token = loginRes.body.data.token;

      const res = await request(app)
        .post('/api/v1/emergencies')
        .set('Authorization', `Bearer ${token}`)
        .send({
          categoryId: 'stroke',
          location: {
            address: 'Saket District Centre, New Delhi',
            lat: 28.5284,
            lon: 77.2114,
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.data.userId).toBe('usr-001');
    });
  });

  describe('GET /api/v1/emergencies/:idOrTicketNumber (Public Tracking)', () => {
    it('retrieves active incident by human-readable ticket number', async () => {
      // Create SOS
      const createRes = await request(app)
        .post('/api/v1/emergencies')
        .send({
          categoryId: 'breathing',
          location: { address: 'Delhi Cantonment' },
        });
      const ticketNumber = createRes.body.data.ticketNumber;

      // Track by ticket
      const trackRes = await request(app).get(`/api/v1/emergencies/${ticketNumber}`);
      expect(trackRes.status).toBe(200);
      expect(trackRes.body.data.ticketNumber).toBe(ticketNumber);
      expect(trackRes.body.data.is_prototype_request).toBe(true);
    });

    it('returns 404 for non-existent ticket number', async () => {
      const res = await request(app).get('/api/v1/emergencies/EMG-NONEXISTENT-9999');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Emergency State Machine Transitions & Actions', () => {
    it('selects destination hospital and advances status to HOSPITAL_SELECTED', async () => {
      const createRes = await request(app)
        .post('/api/v1/emergencies')
        .send({ categoryId: 'cardiac' });
      const emergencyId = createRes.body.data.id;

      const selectRes = await request(app)
        .post(`/api/v1/emergencies/${emergencyId}/select-hospital`)
        .send({ hospitalId: 'hosp-001' });

      expect(selectRes.status).toBe(200);
      expect(selectRes.body.data.status).toBe('HOSPITAL_SELECTED');
      expect(selectRes.body.data.hospital.id).toBe('hosp-001');
    });

    it('requests an ambulance and assigns fleet vehicle', async () => {
      const createRes = await request(app)
        .post('/api/v1/emergencies')
        .send({ categoryId: 'cardiac' });
      const emergencyId = createRes.body.data.id;

      await request(app)
        .post(`/api/v1/emergencies/${emergencyId}/select-hospital`)
        .send({ hospitalId: 'hosp-004' });

      const ambRes = await request(app)
        .post(`/api/v1/emergencies/${emergencyId}/request-ambulance`)
        .send({ ambulanceType: 'ALS' });

      expect(ambRes.status).toBe(200);
      expect(ambRes.body.data.status).toBe('AMBULANCE_REQUESTED');
      expect(ambRes.body.data.ambulance).toBeDefined();
      expect(ambRes.body.data.ambulance.trackingMode).toBe('SIMULATED_DEMO_TRACKING');
    });

    it('cancels emergency and releases assigned ambulance', async () => {
      const createRes = await request(app)
        .post('/api/v1/emergencies')
        .send({ categoryId: 'cardiac' });
      const emergencyId = createRes.body.data.id;

      await request(app)
        .post(`/api/v1/emergencies/${emergencyId}/select-hospital`)
        .send({ hospitalId: 'hosp-001' });

      await request(app)
        .post(`/api/v1/emergencies/${emergencyId}/request-ambulance`)
        .send({ ambulanceType: 'ALS' });

      // Cancel
      const cancelRes = await request(app)
        .post(`/api/v1/emergencies/${emergencyId}/cancel`)
        .send({ reason: 'False alarm by bystander' });

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.status).toBe('CANCELLED');
      expect(cancelRes.body.data.cancellationReason).toBe('False alarm by bystander');
    });

    it('rejects invalid state machine jump with 400', async () => {
      const createRes = await request(app)
        .post('/api/v1/emergencies')
        .send({ categoryId: 'cardiac' });
      const emergencyId = createRes.body.data.id;

      // Try jumping directly from INITIATED to COMPLETED
      const invalidRes = await request(app)
        .patch(`/api/v1/emergencies/${emergencyId}/status`)
        .send({ status: 'COMPLETED' });

      expect(invalidRes.status).toBe(400);
      expect(invalidRes.body.message).toContain('Invalid status transition');
    });

    it('rejects guest token attempting to update operational status with 403', async () => {
      const createRes = await request(app)
        .post('/api/v1/emergencies')
        .send({ categoryId: 'cardiac' });
      const emergencyId = createRes.body.data.id;
      const guestAccessToken = createRes.body.data.guestAccessToken;

      // Select hospital first so transition to AMBULANCE_REQUESTED is valid in FSM
      await request(app)
        .post(`/api/v1/emergencies/${emergencyId}/select-hospital`)
        .set('x-guest-access-token', guestAccessToken)
        .send({ hospitalId: 'hosp-001' });

      // Attempt operational PATCH /status with guest token
      const patchRes = await request(app)
        .patch(`/api/v1/emergencies/${emergencyId}/status`)
        .set('x-guest-access-token', guestAccessToken)
        .send({ status: 'AMBULANCE_REQUESTED' });

      expect(patchRes.status).toBe(403);
      expect(patchRes.body.message).toContain('Citizen users and guests are not permitted to manually alter operational status');
    });
  });

  describe('GET /api/v1/emergencies (Protected Listing)', () => {
    it('requires authentication to list incidents', async () => {
      const res = await request(app).get('/api/v1/emergencies');
      expect(res.status).toBe(401);
    });

    it('allows authenticated citizen to view their own incident history', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'citizen.rohan@lifelink.org',
          password: 'LifeLink@2026!',
        });
      const token = loginRes.body.data.token;

      const res = await request(app)
        .get('/api/v1/emergencies')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      // All returned emergencies must belong to Rohan
      res.body.data.forEach((emg) => {
        expect(emg.userId).toBe('usr-001');
      });
    });
  });
});
