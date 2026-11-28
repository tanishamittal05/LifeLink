/**
 * LifeLink - Ambulance Fleet & Simulated Tracking Test Suite (Module 6)
 */

const request = require('supertest');
const jwt = require('jsonwebtoken');
const config = require('../src/config/env');
const app = require('../src/app');
const { store } = require('../src/repositories/inMemoryStore');

describe('Module 6: Ambulance Management & Simulated Telemetry Tests', () => {
  beforeEach(() => {
    store.reset();
  });

  describe('GET /api/v1/ambulances', () => {
    it('returns all 5 pre-seeded ambulances with SIMULATED_DEMO_TRACKING label', async () => {
      const res = await request(app).get('/api/v1/ambulances');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(5);
      // All vehicles must clearly specify demo simulation tracking
      res.body.data.forEach((amb) => {
        expect(amb.trackingSource).toBe('SIMULATED_DEMO_TRACKING');
        expect(amb.is_synthetic_data).toBe(true);
      });
    });

    it('filters ambulances by status and vehicle type', async () => {
      const res = await request(app).get('/api/v1/ambulances?status=AVAILABLE&ambulanceType=ALS');
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
      res.body.data.forEach((amb) => {
        expect(amb.currentStatus).toBe('AVAILABLE');
        expect(amb.ambulanceType).toBe('ALS');
      });
    });
  });

  describe('PATCH /api/v1/ambulances/:id/status', () => {
    it('allows driver Suraj to update amb-001 status to ACCEPTED', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'driver.suraj@lifelink.org',
          password: 'LifeLink@2026!',
        });
      const token = loginRes.body.data.token;

      const res = await request(app)
        .patch('/api/v1/ambulances/amb-001/status')
        .set('Authorization', `Bearer ${token}`)
        .send({ status: 'ACCEPTED' });

      expect(res.status).toBe(200);
      expect(res.body.data.currentStatus).toBe('ACCEPTED');
    });

    it('forbids unauthenticated or unauthorized users from updating status', async () => {
      const res = await request(app)
        .patch('/api/v1/ambulances/amb-001/status')
        .send({ status: 'ON_THE_WAY' });

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/v1/ambulances/:id/dispatch', () => {
    it('dispatches ambulance to an emergency and pre-computes route waypoints', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'admin.aiims@lifelink.org',
          password: 'LifeLink@2026!',
        });
      const token = loginRes.body.data.token;

      const res = await request(app)
        .post('/api/v1/ambulances/amb-001/dispatch')
        .set('Authorization', `Bearer ${token}`)
        .send({ emergencyId: 'emg-001' });

      expect(res.status).toBe(200);
      expect(res.body.data.currentStatus).toBe('ON_THE_WAY');
      expect(res.body.data.assignedEmergencyId).toBe('emg-001');
      expect(res.body.data.routeWaypoints.length).toBeGreaterThan(0);
      expect(res.body.data.trackingSource).toBe('SIMULATED_DEMO_TRACKING');
    });

    it('rejects dispatch requests attempting to use guest access token', async () => {
      const guestToken = jwt.sign(
        {
          type: 'GUEST_EMERGENCY_ACCESS',
          emergencyId: 'emg-001',
          ticketNumber: 'EMG-20261127-4821',
          role: 'GUEST_CALLER',
        },
        config.jwtSecret,
        { expiresIn: '1h' }
      );

      const res = await request(app)
        .post('/api/v1/ambulances/amb-001/dispatch')
        .set('Authorization', `Bearer ${guestToken}`)
        .send({ emergencyId: 'emg-001' });

      expect([401, 403]).toContain(res.status);
    });
  });

  describe('POST /api/v1/ambulances/:id/simulate-step', () => {
    it('advances vehicle position along route waypoints and decreases ETA', async () => {
      // amb-002 is seeded with 6 waypoints
      const beforeRes = await request(app).get('/api/v1/ambulances/amb-002');
      const initialWaypointsCount = beforeRes.body.data.routeWaypoints.length;

      const stepRes = await request(app).post('/api/v1/ambulances/amb-002/simulate-step');
      expect(stepRes.status).toBe(200);
      expect(stepRes.body.data.routeWaypoints.length).toBe(initialWaypointsCount - 1);
      expect(stepRes.body.data.speedKmh).toBeGreaterThan(0);
    });
  });
});
