/**
 * LifeLink - Emergency Response Serializers
 * Enforces role-specific allowlists to eliminate raw database record leakage.
 */

/**
 * 1. Minimal Public Status (Public & Unrelated Authenticated Users)
 */
const serializePublicStatus = (e) => {
  if (!e) return null;
  return {
    id: e.id,
    ticketNumber: e.ticketNumber,
    status: e.status,
    categoryName: e.categoryName,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
    is_minimal_public_status: true,
    notice: 'Full emergency telemetry and clinical details require authorization or a valid guest access token.',
  };
};

/**
 * 2. Incident Requester (Citizen User or Verified Guest with Token)
 */
const serializeUserEmergency = (e) => {
  if (!e) return null;
  return {
    id: e.id,
    ticketNumber: e.ticketNumber,
    userId: e.userId || null,
    status: e.status,
    categoryName: e.categoryName,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
    callerName: e.callerName || null,
    callerPhone: e.callerPhone || null,
    location: {
      address: e.location?.address || null,
      lat: e.location?.lat ?? null,
      lon: e.location?.lon ?? null,
      acquisitionMode: e.location?.acquisitionMode || 'UNKNOWN',
      hasCoordinates:
        e.location?.hasCoordinates !== undefined
          ? e.location.hasCoordinates
          : e.location?.lat !== null && e.location?.lat !== undefined,
      isLocationConfirmed:
        e.location?.isLocationConfirmed !== undefined
          ? e.location.isLocationConfirmed
          : e.location?.lat !== null && e.location?.lat !== undefined,
    },
    patientDetails: {
      name: e.patientDetails?.name || null,
      age: e.patientDetails?.age || null,
      gender: e.patientDetails?.gender || null,
      symptoms: e.patientDetails?.symptoms || null,
      consciousness: e.patientDetails?.consciousness || null,
      breathing: e.patientDetails?.breathing || null,
    },
    hospital: e.hospital
      ? {
          id: e.hospital.id,
          name: e.hospital.name,
          address: e.hospital.address,
          phone: e.hospital.phone,
        }
      : null,
    ambulance: e.ambulance
      ? {
          id: e.ambulance.id,
          publicLabel: e.ambulance.publicLabel || 'Assigned Emergency Ambulance',
          ambulanceType: e.ambulance.type || e.ambulance.ambulanceType,
          currentStatus: e.ambulance.currentStatus || e.ambulance.status,
          etaMinutes: e.ambulance.etaMinutes ?? e.ambulance.estimatedMinutes ?? null,
          trackingMode: e.ambulance.trackingMode || 'SIMULATED_DEMO_TRACKING',
        }
      : null,
    cancellationReason: e.cancellationReason || null,
  };
};

/**
 * 3. Hospital Operations (Verified Hospital Admin of receiving hospital)
 */
const serializeHospitalAdminEmergency = (e) => {
  if (!e) return null;
  return {
    id: e.id,
    ticketNumber: e.ticketNumber,
    status: e.status,
    categoryName: e.categoryName,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
    patientDetails: {
      name: e.patientDetails?.name || 'Emergency Patient',
      age: e.patientDetails?.age || null,
      gender: e.patientDetails?.gender || null,
      symptoms: e.patientDetails?.symptoms || null,
      consciousness: e.patientDetails?.consciousness || null,
      breathing: e.patientDetails?.breathing || null,
    },
    location: {
      address: e.location?.address || null,
      lat: e.location?.lat ?? null,
      lon: e.location?.lon ?? null,
      acquisitionMode: e.location?.acquisitionMode || 'UNKNOWN',
      hasCoordinates:
        e.location?.hasCoordinates !== undefined
          ? e.location.hasCoordinates
          : e.location?.lat !== null && e.location?.lat !== undefined,
      isLocationConfirmed:
        e.location?.isLocationConfirmed !== undefined
          ? e.location.isLocationConfirmed
          : e.location?.lat !== null && e.location?.lat !== undefined,
    },
    hospital: {
      id: e.hospital?.id || null,
      name: e.hospital?.name || null,
    },
    ambulance: e.ambulance
      ? {
          id: e.ambulance.id,
          vehicleNumber: e.ambulance.vehicleNumber,
          ambulanceType: e.ambulance.type || e.ambulance.ambulanceType,
          driverName: e.ambulance.driverName,
          driverPhone: e.ambulance.driverPhone,
          currentStatus: e.ambulance.currentStatus || e.ambulance.status,
          etaMinutes: e.ambulance.etaMinutes ?? e.ambulance.estimatedMinutes ?? null,
          trackingMode: e.ambulance.trackingMode || 'SIMULATED_DEMO_TRACKING',
        }
      : null,
    assignedDoctor: e.doctor
      ? {
          id: e.doctor.id,
          name: e.doctor.name,
          specialty: e.doctor.specialty,
        }
      : null,
  };
};

/**
 * 4. Clinical Physician (Doctor EXPLICITLY ASSIGNED to this emergency)
 */
const serializeDoctorEmergency = (e) => {
  if (!e) return null;
  return {
    id: e.id,
    ticketNumber: e.ticketNumber,
    status: e.status,
    categoryName: e.categoryName,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
    patientDetails: {
      name: e.patientDetails?.name || 'Emergency Patient',
      age: e.patientDetails?.age || null,
      gender: e.patientDetails?.gender || null,
      symptoms: e.patientDetails?.symptoms || null,
      consciousness: e.patientDetails?.consciousness || null,
      breathing: e.patientDetails?.breathing || null,
    },
    location: {
      address: e.location?.address || null,
      lat: e.location?.lat ?? null,
      lon: e.location?.lon ?? null,
    },
    hospital: {
      id: e.hospital?.id || null,
      name: e.hospital?.name || null,
    },
    ambulance: e.ambulance
      ? {
          currentStatus: e.ambulance.currentStatus || e.ambulance.status,
          etaMinutes: e.ambulance.etaMinutes ?? e.ambulance.estimatedMinutes ?? null,
        }
      : null,
    triageGuidance: e.triageGuidance || null,
  };
};

/**
 * 5. Ambulance Mission Crew (Assigned Operator)
 */
const serializeAmbulanceOperatorEmergency = (e) => {
  if (!e) return null;
  return {
    id: e.id,
    ticketNumber: e.ticketNumber,
    status: e.status,
    categoryName: e.categoryName,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
    callerName: e.callerName || null,
    callerPhone: e.callerPhone || null,
    pickupLocation: {
      address: e.location?.address || null,
      lat: e.location?.lat ?? null,
      lon: e.location?.lon ?? null,
      acquisitionMode: e.location?.acquisitionMode || 'UNKNOWN',
      hasCoordinates:
        e.location?.hasCoordinates !== undefined
          ? e.location.hasCoordinates
          : e.location?.lat !== null && e.location?.lat !== undefined,
      isLocationConfirmed:
        e.location?.isLocationConfirmed !== undefined
          ? e.location.isLocationConfirmed
          : e.location?.lat !== null && e.location?.lat !== undefined,
    },
    patientDetails: {
      name: e.patientDetails?.name || null,
      age: e.patientDetails?.age || null,
      gender: e.patientDetails?.gender || null,
      symptoms: e.patientDetails?.symptoms || null,
      consciousness: e.patientDetails?.consciousness || null,
      breathing: e.patientDetails?.breathing || null,
    },
    destinationHospital: e.hospital
      ? {
          id: e.hospital.id,
          name: e.hospital.name,
          address: e.hospital.address,
          phone: e.hospital.phone,
          lat: e.hospital.lat ?? null,
          lon: e.hospital.lon ?? null,
        }
      : null,
    routeWaypoints: Array.isArray(e.routeWaypoints)
      ? e.routeWaypoints.map((w) => ({ lat: w.lat, lon: w.lon }))
      : [],
    estimatedMinutes: e.estimatedMinutes ?? null,
  };
};

/**
 * 6. Super Admin (Platform Governance with PII Masking and Strict Allowlist)
 */
const serializeSuperAdminEmergency = (e) => {
  if (!e) return null;
  return {
    id: e.id,
    ticketNumber: e.ticketNumber,
    userId: e.userId || null,
    status: e.status,
    categoryId: e.categoryId || null,
    categoryName: e.categoryName,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
    callerName: e.callerName || null,
    callerPhone: e.callerPhone ? e.callerPhone.replace(/(\d{3})\d{4}(\d{3})/, '$1****$2') : null,
    location: {
      address: e.location?.address || null,
      lat: e.location?.lat ?? null,
      lon: e.location?.lon ?? null,
      acquisitionMode: e.location?.acquisitionMode || 'UNKNOWN',
      hasCoordinates:
        e.location?.hasCoordinates !== undefined
          ? e.location.hasCoordinates
          : e.location?.lat !== null && e.location?.lat !== undefined,
      isLocationConfirmed:
        e.location?.isLocationConfirmed !== undefined
          ? e.location.isLocationConfirmed
          : e.location?.lat !== null && e.location?.lat !== undefined,
    },
    patientDetails: {
      name: e.patientDetails?.name || null,
      age: e.patientDetails?.age || null,
      gender: e.patientDetails?.gender || null,
      symptoms: e.patientDetails?.symptoms || null,
      consciousness: e.patientDetails?.consciousness || null,
      breathing: e.patientDetails?.breathing || null,
    },
    hospital: e.hospital
      ? {
          id: e.hospital.id,
          name: e.hospital.name,
          address: e.hospital.address,
        }
      : null,
    ambulance: e.ambulance
      ? {
          id: e.ambulance.id,
          vehicleNumber: e.ambulance.vehicleNumber,
          ambulanceType: e.ambulance.ambulanceType || e.ambulance.type,
          currentStatus: e.ambulance.currentStatus || e.ambulance.status,
        }
      : null,
    doctor: e.doctor
      ? {
          id: e.doctor.id,
          name: e.doctor.name,
          specialty: e.doctor.specialty,
        }
      : null,
    cancellationReason: e.cancellationReason || null,
  };
};

/**
 * Resolves the appropriate serializer based on caller identity and affiliation
 */
const serializeEmergencyForCaller = (emergency, user = null, hasGuestAccess = false) => {
  if (!emergency) return null;

  if (hasGuestAccess) {
    return serializeUserEmergency(emergency);
  }

  if (user) {
    if (user.role === 'SUPER_ADMIN') {
      return serializeSuperAdminEmergency(emergency);
    }
    if (
      user.role === 'HOSPITAL_ADMIN' &&
      emergency.hospital &&
      (emergency.hospital.id === user.hospitalId || emergency.hospitalId === user.hospitalId)
    ) {
      return serializeHospitalAdminEmergency(emergency);
    }
    if (
      user.role === 'DOCTOR' &&
      emergency.doctor &&
      (emergency.doctor.id === user.doctorId || emergency.doctorId === user.doctorId)
    ) {
      return serializeDoctorEmergency(emergency);
    }
    if (
      user.role === 'AMBULANCE_OPERATOR' &&
      emergency.ambulance &&
      (emergency.ambulance.id === user.ambulanceId || emergency.ambulanceId === user.ambulanceId)
    ) {
      return serializeAmbulanceOperatorEmergency(emergency);
    }
    if (emergency.userId && emergency.userId === user.id) {
      return serializeUserEmergency(emergency);
    }
  }

  return serializePublicStatus(emergency);
};

module.exports = {
  serializePublicStatus,
  serializeUserEmergency,
  serializeHospitalAdminEmergency,
  serializeDoctorEmergency,
  serializeAmbulanceOperatorEmergency,
  serializeSuperAdminEmergency,
  serializeEmergencyForCaller,
};
