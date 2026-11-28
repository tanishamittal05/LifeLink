/**
 * LifeLink - Mock Emergencies Dataset & Category Definitions
 */

export const EMERGENCY_CATEGORIES = [
  {
    id: "cardiac",
    name: "Cardiac Emergencies",
    shortName: "Cardiac",
    iconName: "HeartPulse",
    urgency: "CRITICAL",
    badgeColor: "bg-red-600 text-white",
    description: "Severe crushing chest pain, radiating arm/jaw pain, acute heart attack, cardiac arrest, collapse.",
    requiredDepartment: "Cardiology",
    requiredFacilities: ["CATH_LAB", "ICU", "VENTILATORS"],
    triageGuidance: [
      "Keep patient in a half-sitting position with knees bent.",
      "Do not allow the patient to walk or exert themselves.",
      "Loosen tight collar, belt, or restrictive clothing.",
      "If unconscious and not breathing normally, begin immediate CPR (100-120 compressions/min)."
    ]
  },
  {
    id: "stroke",
    name: "Stroke & Neurological",
    shortName: "Stroke (FAST)",
    iconName: "Brain",
    urgency: "CRITICAL",
    badgeColor: "bg-purple-600 text-white",
    description: "Sudden facial drooping, arm weakness or numbness, slurred speech, acute vision loss, confusion.",
    requiredDepartment: "Neurology",
    requiredFacilities: ["CT_SCAN", "MRI", "ICU"],
    triageGuidance: [
      "Note the exact time symptoms started (critical for thrombolysis window).",
      "Do not give food, water, or aspirin (risk of choking or hemorrhagic stroke).",
      "Place patient in recovery position on their paralyzed side if nauseous."
    ]
  },
  {
    id: "trauma",
    name: "Road Accidents & Severe Trauma",
    shortName: "Accident / Trauma",
    iconName: "AlertTriangle",
    urgency: "CRITICAL",
    badgeColor: "bg-amber-600 text-white",
    description: "High-speed vehicle collision, multiple fractures, profuse external bleeding, blunt abdominal trauma.",
    requiredDepartment: "Orthopedics & Trauma",
    requiredFacilities: ["OT", "BLOOD_BANK", "CT_SCAN"],
    triageGuidance: [
      "Apply direct firm pressure to bleeding sites using clean cloth or dressing.",
      "Do not move the neck or spine unless in imminent danger (fire/explosion).",
      "Keep the patient warm and cover with blanket to prevent shock."
    ]
  },
  {
    id: "breathing",
    name: "Breathing Difficulties & Asphyxia",
    shortName: "Respiratory",
    iconName: "Wind",
    urgency: "CRITICAL",
    badgeColor: "bg-blue-600 text-white",
    description: "Severe asthma attack, stridor, choking, anaphylaxis, cyanosis (blue lips/fingers), acute shortness of breath.",
    requiredDepartment: "Pulmonology",
    requiredFacilities: ["VENTILATORS", "ICU"],
    triageGuidance: [
      "Sit patient upright; leaning slightly forward with hands on knees.",
      "Ensure fresh air ventilation and remove tight clothing around airway.",
      "If patient has a prescribed rescue inhaler or EpiPen, assist them in using it."
    ]
  },
  {
    id: "burns",
    name: "Severe Burns & Scalds",
    shortName: "Burns",
    iconName: "Flame",
    urgency: "URGENT",
    badgeColor: "bg-orange-600 text-white",
    description: "Thermal fire burns, chemical contact, electrical shock burns, extensive blistering covering large body area.",
    requiredDepartment: "General Surgery",
    requiredFacilities: ["ICU", "OT"],
    triageGuidance: [
      "Cool burn under cool running tap water for 15-20 minutes. Never use ice.",
      "Do not burst blisters or peel off clothing stuck to the burnt skin.",
      "Cover loosely with sterile cling wrap or clean non-adherent dressing."
    ]
  },
  {
    id: "blood_pressure",
    name: "Blood Pressure & Hypertensive Crisis",
    shortName: "BP Crisis",
    iconName: "Activity",
    urgency: "URGENT",
    badgeColor: "bg-rose-600 text-white",
    description: "Extremely high blood pressure with severe headache, nosebleed, blurred vision, or sudden hypotensive fainting.",
    requiredDepartment: "Emergency Medicine",
    requiredFacilities: ["ICU"],
    triageGuidance: [
      "Have patient rest quietly in a dark, calm room.",
      "Do not panic or self-administer unverified high doses of antihypertensives.",
      "Monitor pulse and check for neurological symptoms."
    ]
  },
  {
    id: "pregnancy",
    name: "Pregnancy & Labor Complications",
    shortName: "Maternity",
    iconName: "Baby",
    urgency: "CRITICAL",
    badgeColor: "bg-pink-600 text-white",
    description: "Active labor contractions, severe vaginal hemorrhage, preeclampsia (high BP + seizures), amniotic fluid rupture.",
    requiredDepartment: "Obstetrics & Gynecology",
    requiredFacilities: ["NICU", "OT", "BLOOD_BANK"],
    triageGuidance: [
      "Position mother lying on her left side to maximize placental blood flow.",
      "Place clean towels under mother; do not urge voluntary pushing until medical team arrives.",
      "Keep mother calm and breathe slowly in rhythmic patterns."
    ]
  },
  {
    id: "pediatric",
    name: "Pediatric & Infant Emergencies",
    shortName: "Pediatric",
    iconName: "ShieldAlert",
    urgency: "CRITICAL",
    badgeColor: "bg-teal-600 text-white",
    description: "Febrile seizures in infants, high fever with lethargy, swallowing foreign objects, sudden limpness.",
    requiredDepartment: "Pediatrics",
    requiredFacilities: ["PICU", "NICU", "VENTILATORS"],
    triageGuidance: [
      "During a seizure: protect head from hard objects; do not restrain or put anything in mouth.",
      "For choking: perform infant back blows (head lower than torso) or child abdominal thrusts.",
      "Keep child wrapped safely and avoid shaking."
    ]
  },
  {
    id: "other",
    name: "Other Acute Medical Emergencies",
    shortName: "Other Emergency",
    iconName: "HelpCircle",
    urgency: "URGENT",
    badgeColor: "bg-slate-700 text-white",
    description: "Unclassified severe acute distress, poisoning, snake bite, severe abdominal pain, acute allergic reaction.",
    requiredDepartment: "Emergency Medicine",
    requiredFacilities: ["ICU", "OT"],
    triageGuidance: [
      "Keep patient immobilized and monitored.",
      "If poisoning or substance ingestion: retain packaging or sample for medical staff.",
      "Never induce vomiting unless explicitly directed by a poison control expert."
    ]
  }
];

export const MOCK_ACTIVE_EMERGENCIES = [
  {
    id: "emg-001",
    ticketNumber: "EMG-20261127-4821",
    callerPhone: "+91-98765-43210",
    callerName: "Aarav Sharma (Bystander)",
    category: "Cardiac Emergencies",
    location: {
      address: "M-Block Market, Greater Kailash II, New Delhi",
      lat: 28.5355,
      lon: 77.2432,
      acquisitionMode: "BROWSER_GPS"
    },
    status: "ON_THE_WAY", // INITIATED, HOSPITAL_SELECTED, AMBULANCE_REQUESTED, DISPATCHED, ON_THE_WAY, AT_SCENE, PATIENT_PICKED_UP, HOSPITAL_REACHED, COMPLETED
    hospital: {
      id: "hosp-004",
      name: "Fortis Escorts Heart Institute",
      address: "Okhla Road, New Delhi",
      phone: "011-105010",
      suitabilityScore: 98.4,
      lat: 28.5606,
      lon: 77.2796
    },
    ambulance: {
      id: "amb-002",
      vehicleNumber: "DL-1TY-4420",
      type: "ALS",
      driverName: "Manish Rawat",
      driverPhone: "+91-98733-44119",
      etaMinutes: 8,
      trackingMode: "SIMULATED_DEMO_TRACKING"
    },
    doctor: {
      id: "doc-110",
      name: "Dr. Ashok Seth",
      specialty: "Cardiology",
      status: "PREPARING_CATH_LAB"
    },
    createdAt: new Date(Date.now() - 14 * 60 * 1000).toISOString(),
    is_synthetic_data: true,
  },
  {
    id: "emg-002",
    ticketNumber: "EMG-20261127-1048",
    callerPhone: "+91-98100-22331",
    callerName: "Pooja Gupta",
    category: "Stroke & Neurological",
    location: {
      address: "Jasola Vihar Metro Gate 2, New Delhi",
      lat: 28.5420,
      lon: 77.2880,
      acquisitionMode: "MANUAL_MAP_PIN"
    },
    status: "PATIENT_PICKED_UP",
    hospital: {
      id: "hosp-002",
      name: "Indraprastha Apollo Hospital",
      address: "Sarita Vihar, New Delhi",
      phone: "1066",
      suitabilityScore: 95.8,
      lat: 28.5392,
      lon: 77.2917
    },
    ambulance: {
      id: "amb-003",
      vehicleNumber: "DL-1TY-9912",
      type: "BLS",
      driverName: "Harpreet Singh",
      driverPhone: "+91-99100-88223",
      etaMinutes: 4,
      trackingMode: "SIMULATED_DEMO_TRACKING"
    },
    doctor: {
      id: "doc-107",
      name: "Dr. Vivek Chawla",
      specialty: "Neurology",
      status: "ON_CALL"
    },
    createdAt: new Date(Date.now() - 28 * 60 * 1000).toISOString(),
    is_synthetic_data: true,
  },
  {
    id: "emg-003",
    ticketNumber: "EMG-20261127-9912",
    callerPhone: "+91-99887-66554",
    callerName: "Rohan Verma",
    category: "Road Accidents & Severe Trauma",
    location: {
      address: "Ring Road Flyover near Dhaula Kuan, New Delhi",
      lat: 28.5910,
      lon: 77.1610,
      acquisitionMode: "BROWSER_GPS"
    },
    status: "HOSPITAL_REACHED",
    hospital: {
      id: "hosp-001",
      name: "AIIMS New Delhi – Apex Trauma Center",
      address: "Ansari Nagar East, New Delhi",
      phone: "011-26593677",
      suitabilityScore: 99.1,
      lat: 28.5672,
      lon: 77.2100
    },
    ambulance: {
      id: "amb-001",
      vehicleNumber: "DL-1TY-8492",
      type: "ALS",
      driverName: "Suraj Kumar",
      driverPhone: "+91-98188-77112",
      etaMinutes: 0,
      trackingMode: "LIVE_GPS"
    },
    doctor: {
      id: "doc-103",
      name: "Dr. Rajesh Kaul",
      specialty: "Orthopedics & Trauma",
      status: "IN_SURGERY"
    },
    createdAt: new Date(Date.now() - 52 * 60 * 1000).toISOString(),
    is_synthetic_data: true,
  }
];
