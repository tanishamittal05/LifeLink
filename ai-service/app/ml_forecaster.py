"""
LifeLink - Hospital Resource & Bed Demand Machine Learning Forecaster (Module 8)
Trains a Scikit-Learn regression model on synthetic historical ER telemetry
to forecast 24-48 hour bed demand, ICU bed needs, and surge arrival risks.

Strictly marked as: is_synthetic_training_data: true
"""

import datetime
import numpy as np
import pandas as pd
from typing import Dict, Any, List
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

class BedDemandForecaster:
    def __init__(self):
        self.model_er = None
        self.model_beds = None
        self.model_icu = None
        self.metrics = {}
        self.is_trained = False
        self._train_initial_model()

    def _generate_synthetic_historical_data(self, days: int = 90) -> pd.DataFrame:
        """
        Synthesize 90 days of hourly emergency telemetry (2,160 data points)
        incorporating circadian cycles, weekend variations, and seasonal trends.
        """
        np.random.seed(42)
        total_hours = days * 24
        base_time = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=days)
        timestamps = [base_time + datetime.timedelta(hours=i) for i in range(total_hours)]

        hours = np.array([t.hour for t in timestamps])
        dows = np.array([t.weekday() for t in timestamps])
        is_weekend = (dows >= 5).astype(int)

        # Circadian arrival rhythm: peaks in late afternoon/evening (14:00 - 20:00)
        circadian_effect = 6.0 * np.sin((hours - 8) * (2 * np.pi / 24))
        weekend_surge = is_weekend * 3.5

        # Base ER arrivals: average ~ 12 patients/hour with noise
        er_arrivals = np.maximum(
            2,
            np.round(12.0 + circadian_effect + weekend_surge + np.random.normal(0, 2.5, total_hours))
        ).astype(int)

        # General bed demand correlates with arrivals (~ 65% admission rate)
        general_beds = np.maximum(
            5,
            np.round(er_arrivals * 0.65 + np.random.normal(0, 1.5, total_hours))
        ).astype(int)

        # ICU bed demand (~ 18% of admissions need critical care/ICU)
        icu_beds = np.maximum(
            1,
            np.round(general_beds * 0.22 + np.random.normal(0, 0.8, total_hours))
        ).astype(int)

        df = pd.DataFrame({
            "hour": hours,
            "day_of_week": dows,
            "is_weekend": is_weekend,
            "er_arrivals": er_arrivals,
            "general_beds_needed": general_beds,
            "icu_beds_needed": icu_beds,
        })
        return df

    def _train_initial_model(self):
        """
        Train multi-target Scikit-Learn Random Forest models on synthetic dataset.
        """
        df = self._generate_synthetic_historical_data()
        feature_cols = ["hour", "day_of_week", "is_weekend"]

        X = df[feature_cols]
        y_er = df["er_arrivals"]
        y_beds = df["general_beds_needed"]
        y_icu = df["icu_beds_needed"]

        split_idx = int(len(df) * 0.80)
        X_train, X_test = X.iloc[:split_idx], X.iloc[split_idx:]
        y_er_train, y_er_test = y_er.iloc[:split_idx], y_er.iloc[split_idx:]
        y_beds_train, y_beds_test = y_beds.iloc[:split_idx], y_beds.iloc[split_idx:]
        y_icu_train, y_icu_test = y_icu.iloc[:split_idx], y_icu.iloc[split_idx:]

        self.model_er = RandomForestRegressor(n_estimators=60, max_depth=8, random_state=42)
        self.model_er.fit(X_train, y_er_train)
        pred_er = self.model_er.predict(X_test)

        self.model_beds = RandomForestRegressor(n_estimators=60, max_depth=8, random_state=42)
        self.model_beds.fit(X_train, y_beds_train)
        pred_beds = self.model_beds.predict(X_test)

        self.model_icu = RandomForestRegressor(n_estimators=60, max_depth=8, random_state=42)
        self.model_icu.fit(X_train, y_icu_train)
        pred_icu = self.model_icu.predict(X_test)

        # Compute transparent model evaluation metrics
        self.metrics = {
            "er_arrivals": {
                "r2": round(float(r2_score(y_er_test, pred_er)), 3),
                "mae": round(float(mean_absolute_error(y_er_test, pred_er)), 2),
                "rmse": round(float(np.sqrt(mean_squared_error(y_er_test, pred_er))), 2),
            },
            "general_beds": {
                "r2": round(float(r2_score(y_beds_test, pred_beds)), 3),
                "mae": round(float(mean_absolute_error(y_beds_test, pred_beds)), 2),
                "rmse": round(float(np.sqrt(mean_squared_error(y_beds_test, pred_beds))), 2),
            },
            "icu_beds": {
                "r2": round(float(r2_score(y_icu_test, pred_icu)), 3),
                "mae": round(float(mean_absolute_error(y_icu_test, pred_icu)), 2),
                "rmse": round(float(np.sqrt(mean_squared_error(y_icu_test, pred_icu))), 2),
            },
        }
        self.is_trained = True

    def forecast(self, hours_ahead: int = 24) -> Dict[str, Any]:
        """
        Generate hourly demand projections starting from current timestamp.
        """
        if not self.is_trained:
            self._train_initial_model()

        now = datetime.datetime.now(datetime.timezone.utc)
        forecast_entries = []

        for h in range(1, hours_ahead + 1):
            future_dt = now + datetime.timedelta(hours=h)
            features = pd.DataFrame([{
                "hour": future_dt.hour,
                "day_of_week": future_dt.weekday(),
                "is_weekend": 1 if future_dt.weekday() >= 5 else 0,
            }])

            pred_er = float(self.model_er.predict(features)[0])
            pred_beds = float(self.model_beds.predict(features)[0])
            pred_icu = float(self.model_icu.predict(features)[0])

            # Classify surge risk level
            surge_risk = "NORMAL"
            if pred_er >= 16.0 or pred_icu >= 4.0:
                surge_risk = "HIGH_SURGE_RISK"
            elif pred_er >= 13.0:
                surge_risk = "MODERATE_ELEVATION"

            forecast_entries.append({
                "forecast_time": future_dt.isoformat(),
                "hour_of_day": future_dt.hour,
                "predicted_er_arrivals": round(pred_er, 1),
                "predicted_general_beds_needed": round(pred_beds, 1),
                "predicted_icu_beds_needed": round(pred_icu, 1),
                "surge_risk": surge_risk,
            })

        # Find peak surge hour
        peak_entry = max(forecast_entries, key=lambda x: x["predicted_er_arrivals"])

        return {
            "is_synthetic_training_data": True,
            "forecast_period_hours": hours_ahead,
            "generated_at": now.isoformat(),
            "model_architecture": "Scikit-Learn Multi-Target Random Forest Regressor",
            "model_performance_metrics": self.metrics,
            "peak_surge_prediction": {
                "time": peak_entry["forecast_time"],
                "hour": peak_entry["hour_of_day"],
                "peak_er_arrivals": peak_entry["predicted_er_arrivals"],
                "surge_risk": peak_entry["surge_risk"],
            },
            "hourly_projections": forecast_entries,
        }

forecaster = BedDemandForecaster()
