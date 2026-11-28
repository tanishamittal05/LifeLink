/**
 * LifeLink - Foundation & Infrastructure Test Suite
 * Validates in-memory store, security middleware, repositories, and health endpoints.
 */

const request = require('supertest');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const config = require('../src/config/env');
const { store } = require('../src/repositories/inMemoryStore');
const tokenRevocationRepository = require('../src/repositories/tokenRevocationRepository');
const userRepository = require('../src/repositories/userRepository');
const emergencyRepository = require('../src/repositories/emergencyRepository');
const hospitalRepository = require('../src/repositories/hospitalRepository');
const doctorRepository = require('../src/repositories/doctorRepository');
const ambulanceRepository = require('../src/repositories/ambulanceRepository');
const auditLogRepository = require('../src/repositories/auditLogRepository');
const { calculateDistanceKm, estimateTravelTimeMinutes } = require('../src/utils/haversine');
const { getRoute } = require('../src/config/osrm');

describe('LifeLink Backend Foundation Tests', () => {
  beforeEach(() => {
    store.reset();
  });

  describe('1. Health and System Status Endpoint', () => {
    it('GET /api/v1/health returns 200 with operational telemetry and store counts', async () => {
      const res = await request(app).get('/api/v1/health');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('ONLINE');
      expect(res.body.data.inMemoryStore.usersCount).toBe(5);
      expect(res.body.data.inMemoryStore.hospitalsCount).toBe(10);
      expect(res.body.data.inMemoryStore.ambulancesCount).toBe(5);
      expect(res.body.data.inMemoryStore.note).toContain('In-memory data resets');
    });

    it('returns 404 for undefined routes in standard error format', async () => {
      const res = await request(app).get('/api/v1/non-existent-endpoint');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Route \'/api/v1/non-existent-endpoint\' not found');
    });
  });

  describe('2. In-Memory Store & Repositories', () => {
    it('verifies default demo accounts use bcrypt with password LifeLink@2026!', async () => {
      const user = await userRepository.findByEmail('citizen.rohan@lifelink.org');
      expect(user).toBeDefined();
      expect(user.role).toBe('USER');

      const isMatch = await bcrypt.compare('LifeLink@2026!', user.passwordHash);
      expect(isMatch).toBe(true);

      const wrongMatch = await bcrypt.compare('WrongPassword', user.passwordHash);
      expect(wrongMatch).toBe(false);
    });

    it('maintains data immutability through repository deep clones', async () => {
      const hosp1 = await hospitalRepository.findById('hosp-001');
      hosp1.name = 'MUTATED_NAME_TEST';

      const hosp2 = await hospitalRepository.findById('hosp-001');
      expect(hosp2.name).not.toBe('MUTATED_NAME_TEST');
      expect(hosp2.name).toBe('AIIMS New Delhi – Apex Trauma & Emergency Center');
    });

    it('creates, retrieves, and updates emergency records', async () => {
      const newEmergency = await emergencyRepository.create({
        callerPhone: '+91-99999-88888',
        callerName: 'Test Caller',
        categoryId: 'cardiac',
        categoryName: 'Cardiac Emergencies',
        location: {
          address: 'Connaught Place, New Delhi',
          lat: 28.6315,
          lon: 77.2167,
          acquisitionMode: 'BROWSER_GPS',
        },
      });

      expect(newEmergency.id).toBeDefined();
      expect(newEmergency.ticketNumber).toMatch(/^EMG-\d+-\d+$/);
      expect(newEmergency.status).toBe('INITIATED');
      expect(newEmergency.is_prototype_request).toBe(true);

      const updated = await emergencyRepository.updateStatus(newEmergency.id, 'HOSPITAL_SELECTED', {
        hospital: { id: 'hosp-001', name: 'AIIMS' },
      });
      expect(updated.status).toBe('HOSPITAL_SELECTED');
      expect(updated.hospital.id).toBe('hosp-001');
    });

    it('updates bed counts and resets telemetry timestamp', async () => {
      const before = await hospitalRepository.findById('hosp-001');
      const updated = await hospitalRepository.updateBeds('hosp-001', {
        availableIcu: 10,
      });

      expect(updated.beds.availableIcu).toBe(10);
      expect(new Date(updated.last_resource_update).getTime()).toBeGreaterThanOrEqual(
        new Date(before.last_resource_update).getTime()
      );
    });

    it('manages token revocation lifecycle', async () => {
      const testToken = 'sample_revoked_jwt_token_xyz';
      expect(await tokenRevocationRepository.isRevoked(testToken)).toBe(false);

      await tokenRevocationRepository.revoke(testToken);
      expect(await tokenRevocationRepository.isRevoked(testToken)).toBe(true);

      await tokenRevocationRepository.clear();
      expect(await tokenRevocationRepository.isRevoked(testToken)).toBe(false);
    });

    it('creates and filters audit log entries', async () => {
      await auditLogRepository.create({
        userId: 'usr-005',
        userName: 'Admin',
        role: 'SUPER_ADMIN',
        action: 'VERIFY_HOSPITAL',
        resourceType: 'HOSPITAL',
        resourceId: 'hosp-010',
        details: 'Approved city care clinic',
      });

      const logs = await auditLogRepository.getAll({ action: 'VERIFY_HOSPITAL' });
      expect(logs.length).toBeGreaterThanOrEqual(1);
      expect(logs[0].action).toBe('VERIFY_HOSPITAL');
      expect(logs[0].resourceId).toBe('hosp-010');
    });
  });

  describe('3. Geodesic Distance & Routing Engine', () => {
    it('computes accurate Haversine distance between two Delhi locations', () => {
      // AIIMS (28.5672, 77.2100) to Fortis Escorts (28.5606, 77.2796) ~ 6.8 km
      const distance = calculateDistanceKm(28.5672, 77.2100, 28.5606, 77.2796);
      expect(distance).toBeGreaterThan(6.0);
      expect(distance).toBeLessThan(8.0);
    });

    it('estimates realistic urban driving travel time', () => {
      const distanceKm = 7.0;
      const timeMinutes = estimateTravelTimeMinutes(distanceKm);
      // At 30 km/h with 1.41 tortuosity factor: (7 * 1.41 / 30) * 60 ~ 19.74 -> 20 mins
      expect(timeMinutes).toBeGreaterThanOrEqual(15);
      expect(timeMinutes).toBeLessThanOrEqual(25);
    });

    it('routes with OSRM or falls back cleanly to Haversine with interpolated waypoints', async () => {
      const route = await getRoute(28.5672, 77.2100, 28.5606, 77.2796);

      expect(route).toBeDefined();
      expect(['OSRM', 'HAVERSINE_FALLBACK']).toContain(route.source);
      expect(route.distanceKm).toBeGreaterThan(0);
      expect(route.travelTimeMinutes).toBeGreaterThan(0);
      expect(route.waypoints.length).toBeGreaterThan(0);
    });
  });
});
