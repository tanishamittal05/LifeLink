"""
LifeLink AI Microservice - Configuration
"""

import os

PORT = int(os.getenv("FASTAPI_PORT", "8000"))
HOST = os.getenv("FASTAPI_HOST", "0.0.0.0")
ENVIRONMENT = os.getenv("ENVIRONMENT", "development")

PROTOTYPE_DISCLAIMER = (
    "LifeLink AI Assistant is an academic capstone non-diagnostic triage support tool. "
    "It is NOT a medical device and CANNOT provide a clinical diagnosis. "
    "If you or someone near you is experiencing a medical emergency, DIAL 112 / 102 IMMEDIATELY."
)
