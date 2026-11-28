/**
 * LifeLink - Phase 6: Comprehensive System Validation & End-to-End Acceptance Tests
 * Validates cross-cutting user journeys, RBAC boundaries, failure handling,
 * Socket.IO isolation, AI safety rules, and data integrity constraints.
 */

const request = require('supertest');
const app = require('../src/app');
const { store } = require('../src/repositories/inMemoryStore');
const ambulanceRepository = require('../src/repositories/ambulanceRepository');
const emergencyRepository = require('../src/repositories/emergencyRepository');
const tokenRevocationRepository = require('../src/repositories/tokenRevocationRepository');
const { ROLES } = require('../src/constants/roles');

describe('Phase 6: Comprehensive System Validation & Security Acceptance Suite', () => {
  beforeEach(() => {
    store.reset();
  });

  const getAuthToken = async (email, password = 'LifeLink@2026!') => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password });
    return res.body.data.token;
  };

  // ============================================================================
  // MODULE 1: END-TO-END EMERGENCY SOS LIFECYCLES
  // ============================================================================
  describe('Module 1: End-to-End Emergency SOS Lifecycles', () => {
    it('executes Journey A: Anonymous bystander SOS -> guest token -> Two-Stage ranking -> hospital selection -> ambulance dispatch -> FSM completion', async () => {
      // 1. Create anonymous emergency request (null userId, landmark location, null coordinates)
      const sosRes = await request(app)
        .post('/api/v1/emergencies')
        .send({
          category: 'cardiac',
          location: {
            address: 'Near AIIMS Metro Gate 2, Ring Road',
            landmark: 'AIIMS Metro Pillar 42',
            coordinates: null,
          },
          callerName: 'Bystander Amit',
          callerPhone: '+91-98111-99887',
        });

      expect(sosRes.status).toBe(201);
      expect(sosRes.body.success).toBe(true);
      expect(sosRes.body.data.ticketNumber).toMatch(/^EMG-/);
      expect(sosRes.body.data.location.hasCoordinates).toBe(false);
      expect(sosRes.body.data.location.lat).toBeNull();
      
      const ticketNumber = sosRes.body.data.ticketNumber;
      const emergencyId = sosRes.body.data.id;
      const guestAccessToken = sosRes.body.data.guestAccessToken;
      expect(guestAccessToken).toBeDefined();

      // 2. Query ranked hospitals using guest access token and non-spatial fallback (Case B)
      const rankedRes = await request(app)
        .get('/api/v1/hospitals/ranked?categoryId=cardiac')
        .set('x-guest-access-token', guestAccessToken);

      expect(rankedRes.status).toBe(200);
      expect(rankedRes.body.data.rankingMode).toBe('NON_SPATIAL_FALLBACK');
      expect(rankedRes.body.data.eligibleHospitals.length).toBeGreaterThan(0);
      
      // Verify first hospital has confirmed cardiac capability and distance/ETA is null
      const targetHospital = rankedRes.body.data.eligibleHospitals[0];
      expect(targetHospital.distanceKm).toBeNull();
      expect(targetHospital.estimatedTimeMinutes).toBeNull();

      // 3. Bind chosen hospital to emergency incident
      const selectHospRes = await request(app)
        .post(`/api/v1/emergencies/${emergencyId}/select-hospital`)
        .set('x-guest-access-token', guestAccessToken)
        .send({ hospitalId: targetHospital.id });

      expect(selectHospRes.status).toBe(200);
      expect(selectHospRes.body.data.hospital.id).toBe(targetHospital.id);

      // 4. Request ambulance dispatch
      const reqAmbRes = await request(app)
        .post(`/api/v1/emergencies/${emergencyId}/request-ambulance`)
        .set('x-guest-access-token', guestAccessToken)
        .send({ ambulanceType: 'ALS' });

      expect(reqAmbRes.status).toBe(200);
      expect(reqAmbRes.body.data.ambulance).toBeDefined();
      const assignedAmbulanceId = reqAmbRes.body.data.ambulance.id;

      // 5. Driver updates ambulance status along mission route
      const driverToken = await getAuthToken('driver.suraj@lifelink.org');
      
      const statusUpdates = ['ON_THE_WAY', 'ARRIVED', 'PATIENT_PICKED_UP', 'HOSPITAL_REACHED'];
      for (const st of statusUpdates) {
        const updateRes = await request(app)
          .patch(`/api/v1/ambulances/${assignedAmbulanceId}/status`)
          .set('Authorization', `Bearer ${driverToken}`)
          .send({ status: st });
        expect(updateRes.status).toBe(200);
        expect(updateRes.body.data.currentStatus).toBe(st);
      }

      // Step emergency FSM through valid lifecycle
      await request(app)
        .patch(`/api/v1/emergencies/${emergencyId}/status`)
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ status: 'ON_THE_WAY' });

      await request(app)
        .patch(`/api/v1/emergencies/${emergencyId}/status`)
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ status: 'AT_SCENE' });

      await request(app)
        .patch(`/api/v1/emergencies/${emergencyId}/status`)
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ status: 'PATIENT_PICKED_UP' });

      await request(app)
        .patch(`/api/v1/emergencies/${emergencyId}/status`)
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ status: 'HOSPITAL_REACHED' });

      // 6. Complete emergency incident
      const completeRes = await request(app)
        .patch(`/api/v1/emergencies/${emergencyId}/status`)
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ status: 'COMPLETED' });

      expect(completeRes.status).toBe(200);
      expect(completeRes.body.data.status).toBe('COMPLETED');

      // 7. Reset ambulance to AVAILABLE
      const availRes = await request(app)
        .patch(`/api/v1/ambulances/${assignedAmbulanceId}/status`)
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ status: 'AVAILABLE' });

      expect(availRes.status).toBe(200);
      expect(availRes.body.data.currentStatus).toBe('AVAILABLE');
    });

    it('executes Journey B: Citizen user registration -> login -> profile update -> authenticated SOS -> history logging', async () => {
      // 1. Register new citizen user
      const uniqueEmail = `test.citizen.${Date.now()}@example.com`;
      const regRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: uniqueEmail,
          password: 'Password@123',
          fullName: 'Test Citizen User',
          phone: '+91-98765-00112',
          role: 'USER',
        });

      expect(regRes.status).toBe(201);
      const userToken = regRes.body.data.token;

      // 2. Update medical profile vitals
      const profRes = await request(app)
        .put('/api/v1/auth/profile')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          medicalProfile: {
            bloodGroup: 'B+',
            allergies: 'Penicillin',
            chronicConditions: 'Asthma',
            emergencyContactName: 'Test Emergency Contact',
            emergencyContactPhone: '+91-98765-99887',
            consentFamilyAlert: true,
          },
        });

      expect(profRes.status).toBe(200);
      expect(profRes.body.data.medicalProfile.bloodGroup).toBe('B+');

      // 3. Initiate authenticated emergency with GPS coordinates
      const emgRes = await request(app)
        .post('/api/v1/emergencies')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          categoryId: 'breathing',
          location: {
            address: 'Saket District Centre, New Delhi',
            lat: 28.5284,
            lon: 77.2185,
            acquisitionMode: 'BROWSER_GPS',
          },
          callerName: 'Test Citizen User',
          callerPhone: '+91-98765-00112',
        });

      expect(emgRes.status).toBe(201);
      const ticket = emgRes.body.data.ticketNumber;
      const emgId = emgRes.body.data.id;

      // 4. Verify citizen dashboard reflects active emergency and updated medical vitals
      const dashRes = await request(app)
        .get('/api/v1/dashboard/user')
        .set('Authorization', `Bearer ${userToken}`);

      expect(dashRes.status).toBe(200);
      expect(dashRes.body.data.user.medicalProfile.bloodGroup).toBe('B+');
      expect(dashRes.body.data.activeEmergencies.some((e) => e.ticketNumber === ticket)).toBe(true);

      // 5. Cancel emergency and verify it moves to past emergency history
      const cancelRes = await request(app)
        .post(`/api/v1/emergencies/${emgId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ reason: 'Symptom resolved, patient stabilized' });

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.status).toBe('CANCELLED');

      const updatedDashRes = await request(app)
        .get('/api/v1/dashboard/user')
        .set('Authorization', `Bearer ${userToken}`);

      expect(updatedDashRes.body.data.activeEmergencies.some((e) => e.ticketNumber === ticket)).toBe(false);
      expect(updatedDashRes.body.data.emergencyHistory.some((e) => e.ticketNumber === ticket)).toBe(true);
    });
  });

  // ============================================================================
  // MODULE 2: RBAC & OPERATIONAL SECURITY BOUNDARIES
  // ============================================================================
  describe('Module 2: RBAC & Operational Security Boundaries', () => {
    it('forbids Citizen User from accessing privileged dashboards and administrative APIs with 403', async () => {
      const userToken = await getAuthToken('citizen.rohan@lifelink.org');

      const hospitalDash = await request(app)
        .get('/api/v1/dashboard/hospital-admin')
        .set('Authorization', `Bearer ${userToken}`);
      expect(hospitalDash.status).toBe(403);

      const doctorDash = await request(app)
        .get('/api/v1/dashboard/doctor')
        .set('Authorization', `Bearer ${userToken}`);
      expect(doctorDash.status).toBe(403);

      const ambulanceDash = await request(app)
        .get('/api/v1/dashboard/ambulance-operator')
        .set('Authorization', `Bearer ${userToken}`);
      expect(ambulanceDash.status).toBe(403);

      const superAdminDash = await request(app)
        .get('/api/v1/dashboard/super-admin')
        .set('Authorization', `Bearer ${userToken}`);
      expect(superAdminDash.status).toBe(403);

      const auditLogs = await request(app)
        .get('/api/v1/audit-logs')
        .set('Authorization', `Bearer ${userToken}`);
      expect(auditLogs.status).toBe(403);
    });

    it('forbids Hospital Admin A from modifying resources of Hospital B with 403', async () => {
      // admin.aiims belongs to hosp-001
      const aiimsAdminToken = await getAuthToken('admin.aiims@lifelink.org');

      // Attempt to modify beds of hosp-002 (Apollo)
      const res = await request(app)
        .patch('/api/v1/hospitals/hosp-002/beds')
        .set('Authorization', `Bearer ${aiimsAdminToken}`)
        .send({ availableIcu: 10 });

      expect(res.status).toBe(403);
      expect(res.body.message).toContain('Forbidden');
    });

    it('forbids Hospital Admin from verifying institutions with 403 (Super Admin only)', async () => {
      const aiimsAdminToken = await getAuthToken('admin.aiims@lifelink.org');

      const res = await request(app)
        .patch('/api/v1/hospitals/hosp-010/verification')
        .set('Authorization', `Bearer ${aiimsAdminToken}`)
        .send({ verification_status: 'VERIFIED' });

      expect(res.status).toBe(403);
    });

    it('forbids Ambulance Operator from updating status of an ambulance they are not assigned to with 403', async () => {
      // Driver Suraj is assigned to amb-001
      const driverSurajToken = await getAuthToken('driver.suraj@lifelink.org');

      // Attempt to update amb-002 (assigned to Manish Rawat)
      const res = await request(app)
        .patch('/api/v1/ambulances/amb-002/status')
        .set('Authorization', `Bearer ${driverSurajToken}`)
        .send({ status: 'ON_THE_WAY' });

      expect(res.status).toBe(403);
    });

    it('rejects revoked authentication tokens with 401', async () => {
      const userToken = await getAuthToken('citizen.rohan@lifelink.org');

      // Explicitly revoke token
      await tokenRevocationRepository.revoke(userToken, 3600);

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(401);
      expect(res.body.message).toContain('revoked');
    });

    it('rejects guest access token attempting to access a different emergency incident with 403', async () => {
      const emgA = await request(app)
        .post('/api/v1/emergencies')
        .send({ categoryId: 'cardiac', location: { address: 'Location A' } });
      const guestTokenA = emgA.body.data.guestAccessToken;

      const emgB = await request(app)
        .post('/api/v1/emergencies')
        .send({ categoryId: 'trauma', location: { address: 'Location B' } });
      const emgBId = emgB.body.data.id;

      // Attempt to modify Emergency B using Guest Token A
      const res = await request(app)
        .post(`/api/v1/emergencies/${emgBId}/select-hospital`)
        .set('x-guest-access-token', guestTokenA)
        .send({ hospitalId: 'hosp-001' });

      expect(res.status).toBe(403);
      expect(res.body.message).toContain('Forbidden');
    });
  });

  // ============================================================================
  // MODULE 3: CONCURRENCY, DISPATCH LOCKS & DATA INTEGRITY
  // ============================================================================
  describe('Module 3: Concurrency, Dispatch Locks & Data Integrity', () => {
    it('prevents double-dispatch of the same ambulance to concurrent emergencies', async () => {
      const driverToken = await getAuthToken('driver.suraj@lifelink.org');
      
      // Reset amb-001 to AVAILABLE
      await ambulanceRepository.updateStatus('amb-001', 'AVAILABLE');

      // Create two independent emergency incidents
      const emg1 = await emergencyRepository.create({
        userId: 'usr-001',
        ticketNumber: 'TKT-CONCUR-001',
        type: 'CARDIAC',
        severity: 'CRITICAL',
      });
      const emg2 = await emergencyRepository.create({
        userId: 'usr-001',
        ticketNumber: 'TKT-CONCUR-002',
        type: 'RESPIRATORY',
        severity: 'HIGH',
      });

      // Dispatch amb-001 to emg1
      const firstDispatch = await request(app)
        .post('/api/v1/ambulances/amb-001/dispatch')
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ emergencyId: emg1.id });

      expect(firstDispatch.status).toBe(200);
      expect(firstDispatch.body.data.currentStatus).toBe('ON_THE_WAY');

      // Attempt concurrent dispatch of amb-001 to emg2 (must fail cleanly with 409 Conflict)
      const secondDispatch = await request(app)
        .post('/api/v1/ambulances/amb-001/dispatch')
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ emergencyId: emg2.id });

      expect(secondDispatch.status).toBe(409);
      expect(secondDispatch.body.message).toContain('already assigned');
    });

    it('strictly applies 0.85 multiplier to stale hospital telemetry (>2 hours old)', async () => {
      const rankedRes = await request(app)
        .get('/api/v1/hospitals/ranked?lat=28.5672&lon=77.2100&categoryId=cardiac');

      expect(rankedRes.status).toBe(200);
      const eligible = rankedRes.body.data.eligibleHospitals;
      
      // Hospital hosp-003 has telemetry age > 2 hours in seedData
      const staleHosp = eligible.find((h) => h.id === 'hosp-003');
      if (staleHosp) {
        expect(staleHosp.stalePenaltyApplied).toBe(true);
        expect(staleHosp.staleMultiplier).toBe(0.85);
      }
    });

    it('strictly excludes unaccredited hospitals (verification_status != VERIFIED) from ranked search', async () => {
      const rankedRes = await request(app)
        .get('/api/v1/hospitals/ranked?lat=28.5672&lon=77.2100&categoryId=cardiac');

      expect(rankedRes.status).toBe(200);
      const eligible = rankedRes.body.data.eligibleHospitals;
      
      // hosp-010 is PENDING verification in seed data
      const pendingHosp = eligible.find((h) => h.id === 'hosp-010');
      expect(pendingHosp).toBeUndefined();
    });
  });

  // ============================================================================
  // MODULE 4: AI CLINICAL TRIAGE SAFETY & RESILIENT FALLBACKS
  // ============================================================================
  describe('Module 4: AI Clinical Triage Safety & Resilient Fallbacks', () => {
    it('detects cardiac emergency red flags and returns non-diagnostic safety response', async () => {
      const res = await request(app)
        .post('/api/v1/ai/triage')
        .send({
          symptoms: 'Crushing central chest tightness radiating to left shoulder with shortness of breath',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.requires_immediate_sos).toBe(true);
      expect(res.body.data.urgency_level).toBe('CRITICAL_EMERGENCY');
      expect(res.body.data.category_id).toBe('cardiac');
      expect(res.body.data.is_diagnostic).toBe(false);
      expect(res.body.data.disclaimer).toBeDefined();
    });

    it('detects stroke FAST warning signs and recommends immediate emergency transport', async () => {
      const res = await request(app)
        .post('/api/v1/ai/triage')
        .send({
          symptoms: 'Sudden facial numbness, drooping on left side, inability to speak clearly',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.requires_immediate_sos).toBe(true);
      expect(res.body.data.category_id).toBe('stroke');
      expect(res.body.data.is_diagnostic).toBe(false);
    });

    it('rejects empty or whitespace-only symptoms with 400 Bad Request', async () => {
      const res = await request(app)
        .post('/api/v1/ai/triage')
        .send({ symptoms: '    ' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('delivers 24-hour bed demand forecast with performance metrics and synthetic provenance', async () => {
      const res = await request(app).get('/api/v1/ai/forecast/beds?hours=24');

      expect(res.status).toBe(200);
      expect(res.body.data.is_synthetic_training_data).toBe(true);
      expect(res.body.data.forecast_period_hours).toBe(24);
      expect(res.body.data.hourly_projections.length).toBe(24);
      expect(res.body.data.model_performance_metrics).toBeDefined();
    });
  });

  // ============================================================================
  // MODULE 5: PLATFORM AUDIT LOGGING & GOVERNANCE
  // ============================================================================
  describe('Module 5: Platform Audit Logging & Governance', () => {
    it('automatically logs administrative actions when Super Admin verifies a hospital', async () => {
      const superAdminToken = await getAuthToken('superadmin@lifelink.gov.in');

      // Verify hosp-010
      const verifyRes = await request(app)
        .patch('/api/v1/hospitals/hosp-010/verification')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ verification_status: 'VERIFIED' });

      expect(verifyRes.status).toBe(200);

      // Query audit logs and verify log entry was recorded
      const logsRes = await request(app)
        .get('/api/v1/audit-logs')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(logsRes.status).toBe(200);
      const verifyLog = logsRes.body.data.find(
        (log) => log.action === 'VERIFY_HOSPITAL' && log.resourceId === 'hosp-010'
      );
      expect(verifyLog).toBeDefined();
      expect(verifyLog.role).toBe('SUPER_ADMIN');
    });

    it('automatically logs doctor duty status changes in append-only audit trail', async () => {
      const docToken = await getAuthToken('dr.vikram@aiims.edu');

      const updateRes = await request(app)
        .patch('/api/v1/doctors/doc-101/duty-status')
        .set('Authorization', `Bearer ${docToken}`)
        .send({ dutyStatus: 'ON_CALL' });

      expect(updateRes.status).toBe(200);

      const superAdminToken = await getAuthToken('superadmin@lifelink.gov.in');
      const logsRes = await request(app)
        .get('/api/v1/audit-logs?resourceType=DOCTOR')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(logsRes.status).toBe(200);
      const dutyLog = logsRes.body.data.find(
        (log) => log.action === 'UPDATE_DOCTOR_DUTY' && log.resourceId === 'doc-101'
      );
      expect(dutyLog).toBeDefined();
    });
  });
});
