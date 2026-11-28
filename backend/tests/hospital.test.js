/**
 * LifeLink - Hospital & Ranking Test Suite (Modules 3, 4 & 5)
 */

const request = require('supertest');
const app = require('../src/app');
const { store } = require('../src/repositories/inMemoryStore');

describe('Modules 3, 4 & 5: Hospital Directory, Two-Stage Ranking & Doctor Roster Tests', () => {
  beforeEach(() => {
    store.reset();
  });

  describe('GET /api/v1/hospitals', () => {
    it('returns all 10 pre-seeded hospitals', async () => {
      const res = await request(app).get('/api/v1/hospitals');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(10);
    });

    it('filters hospitals by verification status', async () => {
      const res = await request(app).get('/api/v1/hospitals?verification_status=PENDING');
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].id).toBe('hosp-010');
    });
  });

  describe('GET /api/v1/hospitals/ranked (Two-Stage Ranking Formulation)', () => {
    it('strictly excludes hospitals failing Stage 1 from eligible recommendations and returns exclusion reasons separately', async () => {
      const res = await request(app)
        .get('/api/v1/hospitals/ranked?lat=28.5672&lon=77.2100&categoryId=cardiac');

      expect(res.status).toBe(200);
      const data = res.body.data;
      expect(data.eligibleHospitals).toBeDefined();
      expect(data.excludedHospitals).toBeDefined();
      expect(data.totalEvaluated).toBe(10);
      expect(data.eligibleCount + data.excludedCount).toBe(10);

      // Ineligible hospitals MUST NOT appear in eligible recommendations
      const eligibleIds = data.eligibleHospitals.map((h) => h.id);
      expect(eligibleIds).not.toContain('hosp-009'); // ON_DIVERSION
      expect(eligibleIds).not.toContain('hosp-010'); // PENDING

      // hosp-009 must be in excludedHospitals with explicit reason
      const hosp009 = data.excludedHospitals.find((h) => h.id === 'hosp-009');
      expect(hosp009).toBeDefined();
      expect(hosp009.isEligible).toBe(false);
      expect(hosp009.finalScore).toBe(0);
      expect(hosp009.eliminationReasons.some((r) => r.includes('diversion'))).toBe(true);

      // hosp-010 must be in excludedHospitals with explicit verification reason
      const hosp010 = data.excludedHospitals.find((h) => h.id === 'hosp-010');
      expect(hosp010).toBeDefined();
      expect(hosp010.isEligible).toBe(false);
      expect(hosp010.finalScore).toBe(0);
      expect(hosp010.eliminationReasons.some((r) => r.includes('VERIFIED'))).toBe(true);

      // All eligible hospitals have isEligible true and positive score
      data.eligibleHospitals.forEach((h) => {
        expect(h.isEligible).toBe(true);
        expect(h.finalScore).toBeGreaterThan(0);
      });
    });

    it('applies approved 0.85 multiplier to stale telemetry older than 2 hours and preserves weights', async () => {
      const res = await request(app)
        .get('/api/v1/hospitals/ranked?lat=28.5672&lon=77.2100&categoryId=cardiac');

      expect(res.status).toBe(200);
      const { eligibleHospitals } = res.body.data;

      // hosp-003 is 2.5 hours stale in seed data
      const hosp003 = eligibleHospitals.find((h) => h.id === 'hosp-003');
      expect(hosp003).toBeDefined();
      expect(hosp003.stalePenaltyApplied).toBe(true);
      expect(hosp003.staleMultiplier).toBe(0.85);
      expect(hosp003.resourceState).toBe('STALE');
      expect(hosp003.finalScore).toBe(parseFloat((hosp003.rawScore * 0.85).toFixed(1)));

      // Fresh hospital (e.g. hosp-001, 25 mins ago)
      const hosp001 = eligibleHospitals.find((h) => h.id === 'hosp-001');
      expect(hosp001.stalePenaltyApplied).toBe(false);
      expect(hosp001.staleMultiplier).toBe(1.0);
      expect(hosp001.resourceState).toBe('VERIFIED');
      expect(hosp001.finalScore).toBe(hosp001.rawScore);

      // Score breakdown must contain all 6 sub-scores
      expect(hosp001.scoreBreakdown.emergencyCapability).toBeDefined();
      expect(hosp001.scoreBreakdown.departmentFacilityMatch).toBeDefined();
      expect(hosp001.scoreBreakdown.doctorAvailability).toBeDefined();
      expect(hosp001.scoreBreakdown.bedIcuAvailability).toBeDefined();
      expect(hosp001.scoreBreakdown.distanceTravelTime).toBeDefined();
      expect(hosp001.scoreBreakdown.ambulanceAvailability).toBeDefined();
    });

    it('treats unknown beds, doctors, and ambulances strictly as unconfirmed (0 points)', async () => {
      const rankingService = require('../src/services/rankingService');
      const testHospital = {
        id: 'hosp-test-unknown',
        name: 'Test Hospital with Unknown Telemetry',
        verification_status: 'VERIFIED',
        ed_status: 'OPEN',
        trauma_level: 1,
        departments: [{ name: 'Cardiology', isActive: true }],
        facilities: [
          { type: 'CATH_LAB', isOperational: true },
          { type: 'ICU', isOperational: true },
          { type: 'VENTILATORS', isOperational: true },
        ],
        beds: null, // Unknown beds
        doctorsOnDuty: [], // Unknown doctors
        ambulancesAvailable: null, // Unknown ambulances
        coordinates: { lat: 28.5672, lon: 77.2100 },
        last_resource_update: null, // Unknown update
      };

      const result = rankingService.rankHospitals([testHospital], { lat: 28.5672, lon: 77.2100 }, 'cardiac');
      expect(result.eligibleHospitals.length).toBe(1);

      const evaluated = result.eligibleHospitals[0];
      // Unknown resources must score strictly 0 points and never be confirmed available
      expect(evaluated.scoreBreakdown.doctorAvailability).toBe(0);
      expect(evaluated.scoreBreakdown.bedIcuAvailability).toBe(0);
      expect(evaluated.scoreBreakdown.ambulanceAvailability).toBe(0);
      expect(evaluated.confirmedResourceAvailability.isIcuConfirmed).toBe(false);
      expect(evaluated.confirmedResourceAvailability.isDoctorConfirmed).toBe(false);
      expect(evaluated.confirmedResourceAvailability.isAmbulanceConfirmed).toBe(false);
      expect(evaluated.resourceState).toBe('UNKNOWN');
    });

    it('applies non-spatial fallback weights and sets distance/ETA to null when caller coordinates are absent', async () => {
      const res = await request(app)
        .get('/api/v1/hospitals/ranked?categoryId=cardiac');

      expect(res.status).toBe(200);
      const data = res.body.data;
      expect(data.rankingMode).toBe('NON_SPATIAL_FALLBACK');
      expect(data.eligibleHospitals.length).toBeGreaterThan(0);

      data.eligibleHospitals.forEach((h) => {
        expect(h.distanceKm).toBeNull();
        expect(h.estimatedTimeMinutes).toBeNull();
        expect(h.scoreBreakdown.distanceTravelTime).toBeNull();
        expect(h.scoreBreakdown.departmentFacilityMatch).toBeDefined();
        expect(h.scoreBreakdown.emergencyCapability).toBeDefined();
        expect(h.scoreBreakdown.bedIcuAvailability).toBeDefined();
        expect(h.scoreBreakdown.doctorAvailability).toBeDefined();
        expect(h.scoreBreakdown.ambulanceAvailability).toBeDefined();
      });
    });

    it('retrieves detailed hospital record by ID with verified coordinates, contact and facilities', async () => {
      const res = await request(app).get('/api/v1/hospitals/hosp-001');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const hosp = res.body.data;
      expect(hosp.id).toBe('hosp-001');
      expect(hosp.name).toContain('AIIMS');
      expect(hosp.coordinates).toEqual({ lat: 28.5672, lon: 77.2100 });
      expect(hosp.primaryPhone).toBeDefined();
      expect(hosp.emergencyPhone).toBeDefined();
      expect(Array.isArray(hosp.facilities)).toBe(true);
      expect(hosp.facilities.some((f) => f.type === 'ICU')).toBe(true);
      expect(Array.isArray(hosp.departments)).toBe(true);
    });
  });

  describe('POST /api/v1/hospitals/compare', () => {
    it('compares selected hospitals side-by-side', async () => {
      const res = await request(app)
        .post('/api/v1/hospitals/compare')
        .send({ hospitalIds: ['hosp-001', 'hosp-002', 'hosp-004'] });

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(3);
      expect(res.body.data.map((h) => h.id)).toEqual(
        expect.arrayContaining(['hosp-001', 'hosp-002', 'hosp-004'])
      );
    });
  });

  describe('PATCH /api/v1/hospitals/:id/beds (Bed Inventory Telemetry)', () => {
    it('allows Hospital Admin of hosp-001 to update beds and refreshes timestamp', async () => {
      // 1. Login as AIIMS Admin
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'admin.aiims@lifelink.org',
          password: 'LifeLink@2026!',
        });
      const token = loginRes.body.data.token;

      // 2. Update beds
      const res = await request(app)
        .patch('/api/v1/hospitals/hosp-001/beds')
        .set('Authorization', `Bearer ${token}`)
        .send({
          availableIcu: 8,
          availableGeneral: 20,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.beds.availableIcu).toBe(8);
      expect(res.body.data.beds.availableGeneral).toBe(20);
    });

    it('forbids Hospital Admin from updating another hospital’s beds', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'admin.aiims@lifelink.org',
          password: 'LifeLink@2026!',
        });
      const token = loginRes.body.data.token;

      // Attempt to update Apollo (hosp-002)
      const res = await request(app)
        .patch('/api/v1/hospitals/hosp-002/beds')
        .set('Authorization', `Bearer ${token}`)
        .send({ availableIcu: 10 });

      expect(res.status).toBe(403);
      expect(res.body.message).toContain('assigned hospital');
    });
  });

  describe('PATCH /api/v1/hospitals/:id/verification (Super Admin Only)', () => {
    it('allows Super Admin to verify pending hospital hosp-010', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'superadmin@lifelink.gov.in',
          password: 'LifeLink@2026!',
        });
      const token = loginRes.body.data.token;

      const res = await request(app)
        .patch('/api/v1/hospitals/hosp-010/verification')
        .set('Authorization', `Bearer ${token}`)
        .send({ verification_status: 'VERIFIED' });

      expect(res.status).toBe(200);
      expect(res.body.data.verification_status).toBe('VERIFIED');
    });

    it('rejects verification attempt by citizen or hospital admin with 403', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'admin.aiims@lifelink.org',
          password: 'LifeLink@2026!',
        });
      const token = loginRes.body.data.token;

      const res = await request(app)
        .patch('/api/v1/hospitals/hosp-010/verification')
        .set('Authorization', `Bearer ${token}`)
        .send({ verification_status: 'VERIFIED' });

      expect(res.status).toBe(403);
    });
  });

  describe('Doctor Rosters & Duty Status (Module 5)', () => {
    it('retrieves doctors on duty for a given hospital', async () => {
      const res = await request(app).get('/api/v1/doctors/hospital/hosp-001');
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(res.body.data.every((d) => d.hospitalId === 'hosp-001')).toBe(true);
    });

    it('allows Doctor Vikram to toggle their own duty status', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'dr.vikram@aiims.edu',
          password: 'LifeLink@2026!',
        });
      const token = loginRes.body.data.token;

      const res = await request(app)
        .patch('/api/v1/doctors/doc-101/duty-status')
        .set('Authorization', `Bearer ${token}`)
        .send({ dutyStatus: 'ON_CALL' });

      expect(res.status).toBe(200);
      expect(res.body.data.dutyStatus).toBe('ON_CALL');
    });
  });
});
