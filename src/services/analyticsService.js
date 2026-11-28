/**
 * LifeLink - Predictive Analytics Service
 * Provides hospital intelligence, occupancy trends, demand forecasts, and ML model evaluations.
 */

import { MOCK_ANALYTICS_DATA } from '../data/mockAnalytics';

export const analyticsService = {
  async getDashboardAnalytics() {
    await new Promise((r) => setTimeout(r, 200));
    return MOCK_ANALYTICS_DATA;
  },

  async getHospitalDemandForecast(hospitalId) {
    await new Promise((r) => setTimeout(r, 250));
    return {
      hospitalId,
      forecast: MOCK_ANALYTICS_DATA.hourlyDemandTrend,
      bedTrends: MOCK_ANALYTICS_DATA.bedOccupancyTrends,
      modelMetadata: MOCK_ANALYTICS_DATA.modelEvaluationMetrics,
      datasetTag: MOCK_ANALYTICS_DATA.datasetTag,
    };
  }
};
