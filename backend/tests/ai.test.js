/**
 * LifeLink - AI Microservice Proxy & Resilient Triage Test Suite (Modules 7 & 8)
 */

const request = require('supertest');
const app = require('../src/app');

describe('Modules 7 & 8: AI Clinical Triage & Bed Demand Forecasting Tests', () => {
  describe('POST /api/v1/ai/triage', () => {
    it('analyzes acute cardiac red-flags and triggers immediate SOS recommendation', async () => {
      const res = await request(app)
        .post('/api/v1/ai/triage')
        .send({
          symptoms: 'Crushing severe chest pain radiating down left arm with cold sweats',
          duration: '20 minutes',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.urgency_level).toBe('CRITICAL_EMERGENCY');
      expect(res.body.data.requires_immediate_sos).toBe(true);
      expect(res.body.data.category_id).toBe('cardiac');
      expect(res.body.data.recommended_department).toBe('Cardiology');
      expect(res.body.data.is_diagnostic).toBe(false);
      expect(res.body.data.disclaimer).toBeDefined();
    });

    it('classifies mild symptoms as non-critical with outpatient advice', async () => {
      const res = await request(app)
        .post('/api/v1/ai/triage')
        .send({
          symptoms: 'Mild sneezing and slightly sore throat since morning',
          duration: '6 hours',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.urgency_level).toBe('MODERATE_URGENT');
      expect(res.body.data.requires_immediate_sos).toBe(false);
      expect(res.body.data.is_diagnostic).toBe(false);
    });

    it('rejects empty symptoms with 400', async () => {
      const res = await request(app)
        .post('/api/v1/ai/triage')
        .send({ symptoms: '' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/ai/forecast/beds', () => {
    it('returns 24-hour bed demand forecast with synthetic dataset label', async () => {
      const res = await request(app).get('/api/v1/ai/forecast/beds?hours=24');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.is_synthetic_training_data).toBe(true);
      expect(res.body.data.forecast_period_hours).toBe(24);
      expect(res.body.data.hourly_projections.length).toBe(24);
      expect(res.body.data.model_performance_metrics).toBeDefined();
    });
  });
});
