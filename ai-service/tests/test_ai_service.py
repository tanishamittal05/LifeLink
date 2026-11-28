"""
LifeLink - AI & Intelligence Microservice Test Suite (Pytest)
"""

import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_check():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ONLINE"
    assert data["model_loaded"] is True
    assert "non-diagnostic" in data["disclaimer"].lower() or "not a medical device" in data["disclaimer"].lower()

def test_triage_red_flag_cardiac():
    payload = {
        "symptoms": "Severe crushing chest pain radiating to jaw and left arm, heavy sweating",
        "duration": "15 minutes"
    }
    response = client.post("/api/v1/triage", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["urgency_level"] == "CRITICAL_EMERGENCY"
    assert data["requires_immediate_sos"] is True
    assert data["category_id"] == "cardiac"
    assert data["recommended_department"] == "Cardiology"
    assert "CATH_LAB" in data["required_facilities"]
    assert data["is_diagnostic"] is False
    assert len(data["first_aid_guidance"]) > 0

def test_triage_red_flag_stroke():
    payload = {
        "symptoms": "Sudden facial droop and slurred speech on right side",
        "duration": "30 minutes"
    }
    response = client.post("/api/v1/triage", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["urgency_level"] == "CRITICAL_EMERGENCY"
    assert data["requires_immediate_sos"] is True
    assert data["category_id"] == "stroke"
    assert data["recommended_department"] == "Neurology"
    assert "CT_SCAN" in data["required_facilities"]
    assert data["is_diagnostic"] is False

def test_triage_moderate_symptom():
    payload = {
        "symptoms": "Mild headache and fatigue after staring at laptop screen all day",
        "duration": "2 hours"
    }
    response = client.post("/api/v1/triage", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["urgency_level"] == "MODERATE_URGENT"
    assert data["requires_immediate_sos"] is False
    assert data["is_diagnostic"] is False

def test_empty_symptoms_rejected():
    response = client.post("/api/v1/triage", json={"symptoms": "   "})
    assert response.status_code == 400

def test_bed_demand_forecast():
    response = client.get("/api/v1/forecast/beds?hours=24")
    assert response.status_code == 200
    data = response.json()
    assert data["is_synthetic_training_data"] is True
    assert data["forecast_period_hours"] == 24
    assert len(data["hourly_projections"]) == 24
    assert "model_performance_metrics" in data
    assert "er_arrivals" in data["model_performance_metrics"]
    assert "peak_surge_prediction" in data
    assert data["peak_surge_prediction"]["peak_er_arrivals"] > 0
