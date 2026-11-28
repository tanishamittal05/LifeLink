"""
LifeLink - AI & Intelligence Microservice (FastAPI)
Provides non-diagnostic emergency triage evaluation and ML bed demand forecasting.
"""

from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app.config import PROTOTYPE_DISCLAIMER
from app.schemas import TriageRequest, TriageResponse, ForecastResponse
from app.triage_rules import analyze_symptoms
from app.ml_forecaster import forecaster

app = FastAPI(
    title="LifeLink AI & Intelligence Service",
    description="Emergency Triage Assistance & Resource Forecasting Service for LifeLink",
    version="1.0.0",
)

# Enable CORS for Express backend and frontend development clients
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {
        "service": "LifeLink AI & Hospital Intelligence Microservice",
        "version": "1.0.0",
        "status": "ONLINE",
        "disclaimer": PROTOTYPE_DISCLAIMER,
    }

@app.get("/api/v1/health")
def health_check():
    return {
        "status": "ONLINE",
        "service": "LifeLink-AI-FastAPI",
        "model_loaded": forecaster.is_trained,
        "disclaimer": PROTOTYPE_DISCLAIMER,
        "is_synthetic_training_data": True,
    }

@app.post("/api/v1/triage", response_model=TriageResponse)
def clinical_triage(request: TriageRequest):
    """
    Non-diagnostic symptom classification and red-flag escalation.
    """
    if not request.symptoms or len(request.symptoms.strip()) == 0:
        raise HTTPException(status_code=400, detail="Symptoms text cannot be empty.")

    result = analyze_symptoms(request.symptoms, request.duration)
    return result

@app.get("/api/v1/forecast/beds", response_model=ForecastResponse)
def forecast_bed_demand(hours: int = Query(24, ge=1, le=72, description="Hours ahead to forecast")):
    """
    Scikit-Learn Random Forest regression forecast for bed and ICU demand.
    """
    result = forecaster.forecast(hours_ahead=hours)
    return result

if __name__ == "__main__":
    import uvicorn
    from app.config import HOST, PORT
    uvicorn.run("app.main:app", host=HOST, port=PORT, reload=True)
