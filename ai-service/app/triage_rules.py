"""
LifeLink - Non-Diagnostic Clinical Emergency Triage Rules
Strictly adheres to clinical safety: non-diagnostic, immediate red-flag escalation,
and zero artificial delay of life-saving emergency services.
"""

from typing import List, Dict, Any
from app.config import PROTOTYPE_DISCLAIMER

# Red flag keyword mappings to clinical categories and emergency departments
RED_FLAG_MAPPINGS = [
    {
        "category_id": "cardiac",
        "category_name": "Cardiac Emergency",
        "department": "Cardiology",
        "required_facilities": ["CATH_LAB", "ICU", "VENTILATORS"],
        "keywords": [
            "chest pain", "crushing pain", "chest tightness", "heart attack", "cardiac arrest",
            "chest pressure", "radiating to jaw", "radiating to arm", "radiating to shoulder", "angina", "crushing"
        ],
        "first_aid": [
            "Keep patient in a half-sitting position with knees bent.",
            "Do not allow the patient to walk or exert themselves.",
            "Loosen tight collar, belt, or restrictive clothing.",
            "If unconscious and not breathing normally, begin immediate CPR (100-120 compressions/min)."
        ],
    },
    {
        "category_id": "stroke",
        "category_name": "Acute Stroke",
        "department": "Neurology",
        "required_facilities": ["CT_SCAN", "MRI", "ICU"],
        "keywords": [
            "facial droop", "slurred speech", "stroke", "arm weakness",
            "one side weak", "paralysis", "sudden confusion", "vision loss",
            "drooping", "droop", "facial numbness", "inability to speak"
        ],
        "first_aid": [
            "Note the exact time symptoms started (critical for thrombolysis window).",
            "Do not give food, water, or aspirin (risk of choking or hemorrhagic stroke).",
            "Place patient in recovery position on their paralyzed side if nauseous."
        ],
    },
    {
        "category_id": "trauma",
        "category_name": "Accident & Severe Trauma",
        "department": "Orthopedics & Trauma",
        "required_facilities": ["OT", "BLOOD_BANK", "CT_SCAN", "ICU"],
        "keywords": [
            "accident", "severe bleeding", "fracture", "profuse bleeding",
            "head injury", "hit by vehicle", "stab", "gunshot", "crush injury"
        ],
        "first_aid": [
            "Apply direct firm pressure to bleeding sites using clean cloth or dressing.",
            "Do not move the neck or spine unless in imminent danger.",
            "Keep the patient warm and cover with blanket to prevent shock."
        ],
    },
    {
        "category_id": "breathing",
        "category_name": "Severe Respiratory Distress",
        "department": "Pulmonology",
        "required_facilities": ["VENTILATORS", "ICU"],
        "keywords": [
            "cannot breathe", "gasping", "choking", "asphyxia",
            "severe asthma", "turning blue", "cyanosis", "suffocation"
        ],
        "first_aid": [
            "Help the patient sit upright and lean forward slightly.",
            "Ensure airway is clear of obstructions; perform Heimlich maneuver if actively choking.",
            "Administer prescribed emergency inhaler / bronchodilator if available."
        ],
    },
    {
        "category_id": "burns",
        "category_name": "Severe Burns",
        "department": "General Surgery",
        "required_facilities": ["OT", "ICU"],
        "keywords": [
            "severe burn", "acid burn", "chemical burn", "fire burn", "explosion"
        ],
        "first_aid": [
            "Cool the burn area under cool running water for at least 10-20 minutes.",
            "Do not apply ice, butter, oils, or home remedies.",
            "Cover loosely with a clean, sterile, non-adherent dressing."
        ],
    },
    {
        "category_id": "poisoning",
        "category_name": "Poisoning & Ingestion",
        "department": "Emergency Medicine",
        "required_facilities": ["ICU", "PHARMACY"],
        "keywords": [
            "poison", "toxic", "snake bite", "overdose", "swallowed chemical", "pesticide"
        ],
        "first_aid": [
            "Keep patient immobilized and calm.",
            "Retain packaging or substance container for emergency physicians.",
            "Never induce vomiting unless directed by a poison control center."
        ],
    },
]

def analyze_symptoms(text: str, reported_duration: str = None) -> Dict[str, Any]:
    """
    Non-diagnostic symptom analysis matching against clinical urgency criteria.
    """
    clean_text = text.lower()
    matched_mapping = None

    for mapping in RED_FLAG_MAPPINGS:
        for kw in mapping["keywords"]:
            if kw in clean_text:
                matched_mapping = mapping
                break
        if matched_mapping:
            break

    if matched_mapping:
        return {
            "urgency_level": "CRITICAL_EMERGENCY",
            "requires_immediate_sos": True,
            "category_id": matched_mapping["category_id"],
            "category_name": matched_mapping["category_name"],
            "recommended_department": matched_mapping["department"],
            "required_facilities": matched_mapping["required_facilities"],
            "recommended_action": (
                "CRITICAL EMERGENCY INDICATORS DETECTED. DO NOT DELAY CARE. "
                "Initiate 1-Click LifeLink SOS or dial 112 / 102 immediately."
            ),
            "first_aid_guidance": matched_mapping["first_aid"],
            "is_diagnostic": False,
            "disclaimer": PROTOTYPE_DISCLAIMER,
            "is_synthetic_ai_guidance": True,
        }

    # Moderate or unclassified acute condition
    return {
        "urgency_level": "MODERATE_URGENT",
        "requires_immediate_sos": False,
        "category_id": "other",
        "category_name": "General Acute Medical Assessment",
        "recommended_department": "Emergency Medicine",
        "required_facilities": ["ICU"],
        "recommended_action": (
            "Symptoms do not match acute life-threatening red flags, but clinical evaluation is advised. "
            "Visit the nearest urgent care facility or consult a certified physician."
        ),
        "first_aid_guidance": [
            "Rest in a comfortable, quiet position.",
            "Monitor vital signs and temperature.",
            "If symptoms suddenly worsen or severe chest pain/breathlessness develops, initiate SOS immediately."
        ],
        "is_diagnostic": False,
        "disclaimer": PROTOTYPE_DISCLAIMER,
        "is_synthetic_ai_guidance": True,
    }
