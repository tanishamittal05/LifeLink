"""
LifeLink AI Service - Pydantic Request & Response Schemas
"""

from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class TriageRequest(BaseModel):
    symptoms: str = Field(..., description="Description of patient acute symptoms or complaint")
    duration: Optional[str] = Field(None, description="Reported duration of symptoms (e.g. '30 minutes')")
    patient_age: Optional[int] = Field(None, ge=0, le=125, description="Patient age in years")

class TriageResponse(BaseModel):
    urgency_level: str
    requires_immediate_sos: bool
    category_id: str
    category_name: str
    recommended_department: str
    required_facilities: List[str]
    recommended_action: str
    first_aid_guidance: List[str]
    is_diagnostic: bool = False
    disclaimer: str
    is_synthetic_ai_guidance: bool = True

class ForecastResponse(BaseModel):
    is_synthetic_training_data: bool = True
    forecast_period_hours: int
    generated_at: str
    model_architecture: str
    model_performance_metrics: Dict[str, Any]
    peak_surge_prediction: Dict[str, Any]
    hourly_projections: List[Dict[str, Any]]
