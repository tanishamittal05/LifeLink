/**
 * LifeLink - Emergency Categories & Clinical Routing Rules
 * Maps clinical emergency categories to required departments, facilities, and urgency.
 */

const EMERGENCY_CATEGORIES = Object.freeze([
  {
    id: 'cardiac',
    name: 'Cardiac Emergency / Heart Attack',
    shortName: 'Cardiac Arrest',
    urgency: 'CRITICAL',
    requiredDepartment: 'Cardiology',
    requiredFacilities: ['CATH_LAB', 'ICU', 'VENTILATORS'],
    description: 'Crushing retrosternal chest pain, radiating arm pain, diaphoresis, sudden collapse.',
  },
  {
    id: 'stroke',
    name: 'Acute Ischemic / Hemorrhagic Stroke',
    shortName: 'Stroke Symptoms',
    urgency: 'CRITICAL',
    requiredDepartment: 'Neurology',
    requiredFacilities: ['CT_SCAN', 'MRI', 'ICU'],
    description: 'Sudden facial droop, unilateral arm weakness, slurred speech (FAST criteria).',
  },
  {
    id: 'trauma',
    name: 'Polytrauma & Road Traffic Accident',
    shortName: 'Severe Injury / Accident',
    urgency: 'CRITICAL',
    requiredDepartment: 'Orthopedics & Trauma',
    requiredFacilities: ['OT', 'BLOOD_BANK', 'CT_SCAN', 'ICU'],
    description: 'High-velocity impact, multiple bone fractures, blunt abdominal trauma, hemorrhage.',
  },
  {
    id: 'breathing',
    name: 'Severe Respiratory Distress',
    shortName: 'Breathing Difficulty',
    urgency: 'CRITICAL',
    requiredDepartment: 'Pulmonology',
    requiredFacilities: ['VENTILATORS', 'ICU'],
    description: 'Acute asthma exacerbation, foreign body choking, acute pulmonary edema, cyanosis.',
  },
  {
    id: 'pediatric',
    name: 'Pediatric Emergency & Neonatal Shock',
    shortName: 'Pediatric Crisis',
    urgency: 'CRITICAL',
    requiredDepartment: 'Pediatrics',
    requiredFacilities: ['NICU', 'PICU'],
    description: 'Febrile seizures, neonatal respiratory failure, severe dehydration, pediatric trauma.',
  },
  {
    id: 'pregnancy',
    name: 'Obstetric Crisis & Eclampsia',
    shortName: 'Pregnancy Emergency',
    urgency: 'CRITICAL',
    requiredDepartment: 'Obstetrics & Gynecology',
    requiredFacilities: ['OT', 'BLOOD_BANK', 'NICU'],
    description: 'Heavy antepartum hemorrhage, eclamptic seizures, obstructed active labor.',
  },
  {
    id: 'burns',
    name: 'Severe Thermal & Chemical Burns',
    shortName: 'Severe Burns',
    urgency: 'URGENT',
    requiredDepartment: 'General Surgery',
    requiredFacilities: ['OT', 'ICU'],
    description: 'Burns exceeding 20% TBSA, inhalation injury, deep partial or full-thickness burns.',
  },
  {
    id: 'sepsis',
    name: 'Septic Shock & Systemic Infection',
    shortName: 'Septic Shock',
    urgency: 'CRITICAL',
    requiredDepartment: 'Emergency Medicine',
    requiredFacilities: ['ICU', 'BLOOD_BANK', 'VENTILATORS'],
    description: 'High persistent fever, refractory hypotension, altered mental status, lactic acidosis.',
  },
  {
    id: 'poisoning',
    name: 'Acute Poisoning & Toxic Ingestion',
    shortName: 'Other Medical Emergency',
    urgency: 'CRITICAL',
    requiredDepartment: 'Emergency Medicine',
    requiredFacilities: ['ICU', 'PHARMACY'],
    description: 'Organophosphate ingestion, chemical inhalation, drug overdose, snake envenomation.',
  },
]);

module.exports = {
  EMERGENCY_CATEGORIES,
};
