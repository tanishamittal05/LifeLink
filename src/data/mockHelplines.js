/**
 * LifeLink - Emergency Helplines Directory
 * Direct-dial emergency contact numbers for immediate telephone dispatch.
 */

export const MOCK_HELPLINES = [
  {
    id: "hl-001",
    name: "Unified National Emergency Service",
    number: "112",
    category: "All-in-One Emergency",
    description: "National emergency responder for Police, Fire, and Ambulance across all Indian states and Union Territories.",
    badge: "Government of India",
    isTollFree: true,
    availableHours: "24/7/365",
  },
  {
    id: "hl-002",
    name: "Emergency Medical Transport (Ambulance)",
    number: "108",
    category: "Medical Transport",
    description: "Emergency Medical Response Service (EMRS) providing free ambulance transit and pre-hospital resuscitation.",
    badge: "National Health Mission",
    isTollFree: true,
    availableHours: "24/7/365",
  },
  {
    id: "hl-003",
    name: "Mother & Neonatal Transport Service",
    number: "102",
    category: "Maternity & Infant",
    description: "Janani Shishu Suraksha Karyakram (JSSK) dedicated ambulance service for pregnant mothers and newborns.",
    badge: "Maternity Helpline",
    isTollFree: true,
    availableHours: "24/7/365",
  },
  {
    id: "hl-004",
    name: "Women in Distress Helpline",
    number: "1091",
    category: "Women Safety",
    description: "Dedicated rapid emergency response for women facing assault, harassment, or medical crisis.",
    badge: "National Commission for Women",
    isTollFree: true,
    availableHours: "24/7/365",
  },
  {
    id: "hl-005",
    name: "National Disaster Response Force (NDRF)",
    number: "1078",
    category: "Disaster / Collapse",
    description: "Specialized rescue operations during building collapses, severe flash floods, earthquakes, and train accidents.",
    badge: "Disaster Response",
    isTollFree: true,
    availableHours: "24/7/365",
  },
  {
    id: "hl-006",
    name: "National Blood Bank Tele-Directory",
    number: "1800-180-1104",
    category: "Blood & Plasma",
    description: "e-RaktKosh centralized emergency blood unit inventory and rare blood group donor helpline.",
    badge: "MoHFW e-RaktKosh",
    isTollFree: true,
    availableHours: "24/7/365",
  },
  {
    id: "hl-007",
    name: "National Tele-Mental Health Assistance (Tele-MANAS)",
    number: "14416",
    category: "Mental Health",
    description: "Crisis psychological intervention, acute distress management, and suicide prevention counseling.",
    badge: "NIMHANS / MoHFW",
    isTollFree: true,
    availableHours: "24/7/365",
  }
];

export const MOCK_FAQS = [
  {
    question: "How does LifeLink differ from standard commercial map apps?",
    answer: "Standard map applications simply calculate geographical proximity to any clinic or dispensary. In acute crises (like heart attacks or polytrauma), this can be fatal if the nearest hospital has no ICU beds, no operational Cath Lab, or no on-duty surgeon. LifeLink's Smart Hospital Suitability Engine performs a Two-Stage evaluation: Stage 1 verifies real-time emergency department status, specialized equipment, and bed capacity; Stage 2 scores and ranks hospitals by weighted clinical capability, on-duty specialists, and driving time."
  },
  {
    question: "Do I need to sign up or log in to initiate an emergency SOS?",
    answer: "No. LifeLink strictly enforces zero mandatory registration for emergencies. You or any bystander can tap 'START EMERGENCY' with zero friction. An anonymous session is generated instantly so emergency care is never delayed by forms or passwords."
  },
  {
    question: "What happens if I deny location access or my GPS is not working?",
    answer: "The platform never blocks you! If GPS is unavailable or permission is denied, an interactive map pin selector and a quick landmark search (metro stations, major intersections, district centers) immediately pop up so you can indicate your location in one tap."
  },
  {
    question: "Does the AI Emergency Assistant provide medical diagnoses or prescriptions?",
    answer: "Never. LifeLink AI is strictly a preliminary safe guidance and first-aid triage assistant. It is legally and clinically prohibited from diagnosing diseases or prescribing medicines. Upon recognizing severe red-flag symptoms (e.g. crushing chest pain or stroke signs), it immediately presents a high-priority emergency alert to summon an ambulance without delay."
  },
  {
    question: "How is ambulance dispatch prioritized?",
    answer: "LifeLink prioritizes dispatch based on real-world driving travel times (calculated via road network routing) rather than deceptive straight-line aerial distance. It also checks whether an Advanced Life Support (ALS) or Basic Life Support (BLS) unit is required for the specific emergency category."
  },
  {
    question: "What does the 'STALE DATA WARNING' badge mean?",
    answer: "To ensure patient safety, if a hospital's administrative team has not refreshed their bed and doctor availability counts within the last 2 hours, the algorithm applies an automatic scoring penalty (15% to 30% reduction) and renders a yellow/orange warning badge urging callers to confirm by telephone."
  }
];
