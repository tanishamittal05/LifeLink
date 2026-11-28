/**
 * LifeLink - Demo User Personas for Instant Role Switching
 * Frontend-only authentication for demonstration and evaluation.
 */

export const DEMO_USERS = {
  USER: {
    id: "usr-001",
    email: "citizen.rohan@lifelink.org",
    fullName: "Rohan Verma",
    phone: "+91-98765-43210",
    role: "USER",
    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80",
    medicalProfile: {
      bloodGroup: "O+",
      allergies: "Penicillin, Sulfa drugs",
      chronicConditions: "Hypertension, Mild Asthmatic Bronchitis",
      dateOfBirth: "1994-08-15",
      gender: "Male",
      emergencyContactName: "Kavita Verma (Spouse)",
      emergencyContactPhone: "+91-98765-43219",
      consentFamilyAlert: true,
    },
    savedHospitals: ["hosp-001", "hosp-004"],
    emergencyHistory: [
      {
        ticketNumber: "EMG-20261127-9912",
        category: "Road Accidents & Severe Trauma",
        date: "2026-11-27",
        hospital: "AIIMS New Delhi – Apex Trauma Center",
        status: "COMPLETED",
      },
      {
        ticketNumber: "EMG-20261014-2201",
        category: "Breathing Difficulties & Asphyxia",
        date: "2026-10-14",
        hospital: "Sir Ganga Ram Hospital",
        status: "COMPLETED",
      }
    ]
  },

  HOSPITAL_ADMIN: {
    id: "usr-002",
    email: "admin.aiims@lifelink.org",
    fullName: "Dr. Sunita Kapoor",
    phone: "+91-98111-22334",
    role: "HOSPITAL_ADMIN",
    hospitalId: "hosp-001",
    hospitalName: "AIIMS New Delhi – Apex Trauma Center",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80",
    designation: "Chief Medical Officer & Emergency Operations Director",
    notificationsCount: 4,
  },

  DOCTOR: {
    id: "usr-003",
    email: "dr.vikram@aiims.edu",
    fullName: "Dr. Vikram Sethi",
    phone: "+91-98112-44550",
    role: "DOCTOR",
    doctorId: "doc-101",
    hospitalId: "hosp-001",
    hospitalName: "AIIMS New Delhi – Apex Trauma Center",
    specialty: "Cardiology",
    dutyStatus: "ON_DUTY",
    avatar: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=300&q=80",
    assignedEmergencyTicket: "EMG-20261127-1048",
  },

  AMBULANCE_OPERATOR: {
    id: "usr-004",
    email: "driver.suraj@lifelink.org",
    fullName: "Suraj Kumar",
    phone: "+91-98188-77112",
    role: "AMBULANCE_OPERATOR",
    ambulanceId: "amb-001",
    vehicleNumber: "DL-1TY-8492",
    ambulanceType: "ALS",
    hospitalName: "AIIMS Apex Trauma Center",
    currentStatus: "AVAILABLE",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80",
    tripsCompletedToday: 5,
  },

  SUPER_ADMIN: {
    id: "usr-005",
    email: "superadmin@lifelink.gov.in",
    fullName: "Praveen Nambiar, IAS",
    phone: "+91-98100-00001",
    role: "SUPER_ADMIN",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=300&q=80",
    designation: "Principal Secretary – National Emergency Health Telemetry",
    pendingVerifications: 3,
    systemStatus: "OPTIMAL",
  }
};
