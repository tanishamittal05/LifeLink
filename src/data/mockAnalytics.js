/**
 * LifeLink - Mock Analytics & Predictive Intelligence Dataset
 * Explicitly tagged as DEMONSTRATION / SYNTHETIC DATASET.
 */

export const MOCK_ANALYTICS_DATA = {
  is_synthetic_data: true,
  datasetTag: "SYNTHETIC_DATASET_PROTOTYPE (Phase 2 Simulation)",
  lastUpdated: new Date().toISOString(),

  // Hourly Emergency Arrivals Trend (Historical vs ML Predicted)
  hourlyDemandTrend: [
    { hour: "00:00", actual: 3, predicted: 3.2, icuDemand: 1 },
    { hour: "02:00", actual: 2, predicted: 2.1, icuDemand: 0 },
    { hour: "04:00", actual: 1, predicted: 1.4, icuDemand: 0 },
    { hour: "06:00", actual: 2, predicted: 2.8, icuDemand: 1 },
    { hour: "08:00", actual: 6, predicted: 5.9, icuDemand: 2 },
    { hour: "10:00", actual: 8, predicted: 8.4, icuDemand: 3 },
    { hour: "12:00", actual: 9, predicted: 9.1, icuDemand: 4 },
    { hour: "14:00", actual: 7, predicted: 7.5, icuDemand: 2 },
    { hour: "16:00", actual: 8, predicted: 8.2, icuDemand: 3 },
    { hour: "18:00", actual: 12, predicted: 11.8, icuDemand: 5 }, // Peak commute & trauma hours
    { hour: "20:00", actual: 14, predicted: 13.5, icuDemand: 6 }, // Peak evening surge
    { hour: "22:00", actual: 9, predicted: 9.7, icuDemand: 3 },
  ],

  // Hospital Bed Occupancy Trends (% Over Time)
  bedOccupancyTrends: [
    { day: "Mon", generalOccupancy: 78, icuOccupancy: 85, ventilatorsInUse: 70 },
    { day: "Tue", generalOccupancy: 82, icuOccupancy: 88, ventilatorsInUse: 75 },
    { day: "Wed", generalOccupancy: 79, icuOccupancy: 82, ventilatorsInUse: 68 },
    { day: "Thu", generalOccupancy: 85, icuOccupancy: 91, ventilatorsInUse: 80 },
    { day: "Fri", generalOccupancy: 92, icuOccupancy: 95, ventilatorsInUse: 88 }, // Weekend rush
    { day: "Sat", generalOccupancy: 88, icuOccupancy: 93, ventilatorsInUse: 84 },
    { day: "Sun", generalOccupancy: 80, icuOccupancy: 86, ventilatorsInUse: 72 },
  ],

  // Emergency Categories Distribution Breakdown
  categoryDistribution: [
    { name: "Cardiac", value: 28, color: "#DC2626" },
    { name: "Accident / Trauma", value: 26, color: "#D97706" },
    { name: "Stroke & Neuro", value: 18, color: "#9333EA" },
    { name: "Breathing Difficulty", value: 14, color: "#2563EB" },
    { name: "Pregnancy / Maternity", value: 8, color: "#DB2777" },
    { name: "Severe Burns & Other", value: 6, color: "#0D9488" },
  ],

  // Ambulance Fleet Utilization Status
  ambulanceFleetMetrics: [
    { name: "On Active Trip", value: 14, fill: "#DC2626" },
    { name: "Available (Ready)", value: 22, fill: "#10B981" },
    { name: "En Route to Base", value: 6, fill: "#3B82F6" },
    { name: "Scheduled Maintenance", value: 4, fill: "#64748B" },
  ],

  // Machine Learning Model Evaluation Benchmarks (Scikit-Learn Simulation)
  modelEvaluationMetrics: {
    target: "Hospital Emergency Patient Arrival Volume & ICU Saturation",
    evaluatedDate: "2026-11-27",
    benchmarkResults: [
      {
        modelName: "Linear Regression (Baseline)",
        mae: 1.84,
        rmse: 2.31,
        r2: 0.68,
        status: "Baseline Reference",
        suitability: "Low - Fails to capture non-linear surge spikes"
      },
      {
        modelName: "Random Forest Regressor (Primary Candidate)",
        mae: 0.82,
        rmse: 1.14,
        r2: 0.89,
        status: "Recommended Production Model",
        suitability: "High - Robust to outliers and temporal feature interactions"
      },
      {
        modelName: "XGBoost Regressor (Benchmark)",
        mae: 0.74,
        rmse: 1.02,
        r2: 0.92,
        status: "High-Performance Benchmark",
        suitability: "Optimal - Superior gradient boosting fit across peak hours"
      }
    ]
  },

  // Platform Macro Statistics for Super Admin & Landing Page
  macroStats: {
    totalEmergencyRequests: 12480,
    successfulHospitalAdmissions: 12150,
    averageAmbulanceEtaMinutes: 8.4,
    goldenHourSurvivalImprovement: "34.2%",
    registeredVerifiedHospitals: 42,
    activeOnDutyDoctors: 168,
    trackedAmbulanceFleet: 65,
    systemUptimePercentage: "99.94%",
  }
};
