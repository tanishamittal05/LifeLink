/**
 * LifeLink - Dedicated Role Dashboards & Audit Logs Test Suite (Modules 9 & 10)
 */

const request = require('supertest');
const app = require('../src/app');
const { store } = require('../src/repositories/inMemoryStore');

describe('Modules 9 & 10: Role Dashboards & System Audit Log Tests', () => {
  beforeEach(() => {
    store.reset();
  });

  const getAuthToken = async (email) => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email,
        password: 'LifeLink@2026!',
      });
    return res.body.data.token;
  };

  describe('1. Citizen User Dashboard (GET /api/v1/dashboard/user)', () => {
    it('returns citizen dashboard with medical profile and active emergencies', async () => {
      const token = await getAuthToken('citizen.rohan@lifelink.org');

      const res = await request(app)
        .get('/api/v1/dashboard/user')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('citizen.rohan@lifelink.org');
      expect(res.body.data.user.medicalProfile.bloodGroup).toBe('O+');
      expect(Array.isArray(res.body.data.activeEmergencies)).toBe(true);
      expect(Array.isArray(res.body.data.savedHospitals)).toBe(true);
    });
  });

  describe('2. Hospital Admin Dashboard (GET /api/v1/dashboard/hospital-admin)', () => {
    it('returns hospital admin telemetry for AIIMS New Delhi', async () => {
      const token = await getAuthToken('admin.aiims@lifelink.org');

      const res = await request(app)
        .get('/api/v1/dashboard/hospital-admin')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.hospital.id).toBe('hosp-001');
      expect(res.body.data.occupancyMetrics).toBeDefined();
      expect(res.body.data.occupancyMetrics.occupancyRatePercent).toBeGreaterThanOrEqual(0);
      expect(Array.isArray(res.body.data.doctorsOnDuty)).toBe(true);
      expect(Array.isArray(res.body.data.assignedAmbulances)).toBe(true);
    });
  });

  describe('3. Doctor Dashboard (GET /api/v1/dashboard/doctor)', () => {
    it('returns clinical shift and assigned emergency ticket for Dr. Vikram Sethi', async () => {
      const token = await getAuthToken('dr.vikram@aiims.edu');

      const res = await request(app)
        .get('/api/v1/dashboard/doctor')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.doctor.id).toBe('doc-101');
      expect(res.body.data.doctor.specialty).toBe('Cardiology');
      expect(res.body.data.upcomingShifts.length).toBeGreaterThan(0);
    });
  });

  describe('4. Ambulance Operator Dashboard (GET /api/v1/dashboard/ambulance-operator)', () => {
    it('returns ambulance fleet mission telemetry for Driver Suraj', async () => {
      const token = await getAuthToken('driver.suraj@lifelink.org');

      const res = await request(app)
        .get('/api/v1/dashboard/ambulance-operator')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.ambulance.id).toBe('amb-001');
      expect(res.body.data.trackingMode).toBe('SIMULATED_DEMO_TRACKING');
      expect(res.body.data.equipmentChecklist.length).toBeGreaterThan(0);
    });
  });

  describe('5. Super Admin Platform Dashboard (GET /api/v1/dashboard/super-admin)', () => {
    it('returns platform-wide telemetry KPIs, pending verifications, and audit logs', async () => {
      const token = await getAuthToken('superadmin@lifelink.gov.in');

      const res = await request(app)
        .get('/api/v1/dashboard/super-admin')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.platformKpis.totalHospitals).toBe(10);
      expect(res.body.data.platformKpis.totalFleetAmbulances).toBe(5);
      expect(res.body.data.pendingVerifications.length).toBe(1);
      expect(res.body.data.recentAuditLogs.length).toBeGreaterThan(0);
    });

    it('forbids citizen user from accessing super-admin dashboard with 403', async () => {
      const token = await getAuthToken('citizen.rohan@lifelink.org');

      const res = await request(app)
        .get('/api/v1/dashboard/super-admin')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
    });
  });

  describe('6. System Audit Logs (GET /api/v1/audit-logs)', () => {
    it('allows super admin to query historical security and operational logs', async () => {
      const token = await getAuthToken('superadmin@lifelink.gov.in');

      const res = await request(app)
        .get('/api/v1/audit-logs')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it('forbids non-super-admin from querying audit logs with 403', async () => {
      const token = await getAuthToken('admin.aiims@lifelink.org');

      const res = await request(app)
        .get('/api/v1/audit-logs')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
    });
  });
});
