/**
 * LifeLink - Authentication Test Suite (Module 1)
 */

const request = require('supertest');
const app = require('../src/app');
const { store } = require('../src/repositories/inMemoryStore');

describe('Module 1: Authentication & User Management Tests', () => {
  beforeEach(() => {
    store.reset();
  });

  describe('POST /api/v1/auth/login', () => {
    it('successfully logs in citizen Rohan and returns JWT token', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'citizen.rohan@lifelink.org',
          password: 'LifeLink@2026!',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.email).toBe('citizen.rohan@lifelink.org');
      expect(res.body.data.user.role).toBe('USER');
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });

    it('successfully logs in hospital admin with hospitalId claim', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'admin.aiims@lifelink.org',
          password: 'LifeLink@2026!',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.user.role).toBe('HOSPITAL_ADMIN');
      expect(res.body.data.user.hospitalId).toBe('hosp-001');
    });

    it('rejects incorrect password with 401', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'citizen.rohan@lifelink.org',
          password: 'WrongPassword123!',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Invalid email or password');
    });

    it('rejects non-existent email with 401', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'nonexistent@lifelink.org',
          password: 'LifeLink@2026!',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('validates empty email or password with 400', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'not-an-email',
          password: '',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/v1/auth/register', () => {
    it('registers a new citizen user and enforces role USER', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'newuser@gmail.com',
          password: 'SecurePassword123!',
          fullName: 'Anjali Sharma',
          phone: '+91-98765-00112',
          role: 'SUPER_ADMIN', // Attempted privilege escalation should be ignored
          medicalProfile: {
            bloodGroup: 'B+',
            allergies: 'None',
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.email).toBe('newuser@gmail.com');
      // Must be forced to USER
      expect(res.body.data.user.role).toBe('USER');
      expect(res.body.data.user.medicalProfile.bloodGroup).toBe('B+');
    });

    it('rejects registration with existing email with 409 Conflict', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'citizen.rohan@lifelink.org',
          password: 'SecurePassword123!',
          fullName: 'Duplicate Rohan',
        });

      expect(res.status).toBe(409);
      expect(res.body.message).toContain('already exists');
    });

    it('rejects short passwords under 8 characters with 400', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'shortpass@gmail.com',
          password: '123',
          fullName: 'Short Pass',
        });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.includes('8 characters'))).toBe(true);
    });
  });

  describe('GET /api/v1/auth/me & Session Verification', () => {
    it('returns current profile when valid Bearer token is provided', async () => {
      // 1. Login
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'citizen.rohan@lifelink.org',
          password: 'LifeLink@2026!',
        });
      const token = loginRes.body.data.token;

      // 2. Fetch /me
      const meRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.data.email).toBe('citizen.rohan@lifelink.org');
      expect(meRes.body.data.medicalProfile.bloodGroup).toBe('O+');
    });

    it('rejects /me request without Bearer token with 401', async () => {
      const res = await request(app).get('/api/v1/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/v1/auth/logout & Token Revocation', () => {
    it('revokes token on logout so subsequent requests are rejected', async () => {
      // 1. Login
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'citizen.rohan@lifelink.org',
          password: 'LifeLink@2026!',
        });
      const token = loginRes.body.data.token;

      // 2. Verify token works before logout
      const beforeRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(beforeRes.status).toBe(200);

      // 3. Logout
      const logoutRes = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${token}`);
      expect(logoutRes.status).toBe(200);

      // 4. Subsequent call using revoked token must be rejected with 401
      const afterRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(afterRes.status).toBe(401);
      expect(afterRes.body.message).toContain('revoked');
    });
  });

  describe('PUT /api/v1/auth/profile', () => {
    it('allows citizen to update personal details and medical profile', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'citizen.rohan@lifelink.org',
          password: 'LifeLink@2026!',
        });
      const token = loginRes.body.data.token;

      const updateRes = await request(app)
        .put('/api/v1/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .send({
          phone: '+91-99999-11111',
          medicalProfile: {
            allergies: 'Penicillin, Dust Mites',
            emergencyContactName: 'Kavita Verma',
          },
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.phone).toBe('+91-99999-11111');
      expect(updateRes.body.data.medicalProfile.allergies).toBe('Penicillin, Dust Mites');
      expect(updateRes.body.data.medicalProfile.bloodGroup).toBe('O+'); // Retained
    });
  });

  describe('Production Demo Account Disabling', () => {
    const config = require('../src/config/env');
    const originalEnv = config.nodeEnv;

    afterEach(() => {
      config.nodeEnv = originalEnv;
    });

    it('rejects demo accounts with 403 when NODE_ENV is production', async () => {
      config.nodeEnv = 'production';

      const demoEmails = [
        'citizen.rohan@lifelink.org',
        'admin.aiims@lifelink.org',
        'dr.vikram@aiims.edu',
        'driver.suraj@lifelink.org',
        'superadmin@lifelink.gov.in',
      ];

      for (const email of demoEmails) {
        const res = await request(app)
          .post('/api/v1/auth/login')
          .send({
            email,
            password: 'LifeLink@2026!',
          });

        expect(res.status).toBe(403);
        expect(res.body.success).toBe(false);
        expect(res.body.message).toContain('Pre-seeded demo accounts are strictly disabled in production mode');
      }
    });

    it('allows non-demo registered users to log in when NODE_ENV is production', async () => {
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'real.user@example.com',
          password: 'Password123!',
          fullName: 'Real User',
        });

      config.nodeEnv = 'production';

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'real.user@example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
    });
  });
});
