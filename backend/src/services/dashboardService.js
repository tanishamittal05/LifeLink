/**
 * LifeLink - Role-Based Dashboard Intelligence Service (Modules 9 & 10)
 * Aggregates role-specific KPIs, telemetry, and active operational missions.
 */

const hospitalRepository = require('../repositories/hospitalRepository');
const ambulanceRepository = require('../repositories/ambulanceRepository');
const doctorRepository = require('../repositories/doctorRepository');
const emergencyRepository = require('../repositories/emergencyRepository');
const auditLogRepository = require('../repositories/auditLogRepository');
const userRepository = require('../repositories/userRepository');

class DashboardService {
  /**
   * Citizen User Dashboard
   */
  async getUserDashboard(userId) {
    const user = await userRepository.findById(userId);
    const emergencies = await emergencyRepository.getAll({ userId });
    const allHospitals = await hospitalRepository.getAll();

    const activeEmergencies = emergencies.filter(
      (e) => !['COMPLETED', 'CANCELLED'].includes(e.status)
    );
    const pastEmergencies = emergencies.filter(
      (e) => ['COMPLETED', 'CANCELLED'].includes(e.status)
    );

    const savedHospitals = allHospitals.filter((h) =>
      user?.savedHospitals?.includes(h.id)
    );

    return {
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        medicalProfile: user.medicalProfile,
      },
      activeEmergencies,
      emergencyHistory: pastEmergencies,
      savedHospitals,
      quickHelplines: [
        { name: 'National Emergency', number: '112' },
        { name: 'Ambulance Service', number: '102 / 108' },
        { name: 'Women Helpline', number: '1091' },
      ],
    };
  }

  /**
   * Hospital Admin Dashboard
   */
  async getHospitalAdminDashboard(hospitalId) {
    const hospital = await hospitalRepository.findById(hospitalId);
    if (!hospital) {
      throw { statusCode: 404, message: `Hospital '${hospitalId}' not found.` };
    }

    const doctors = await doctorRepository.findByHospital(hospitalId);
    const ambulances = await ambulanceRepository.getAll({ hospitalId });
    const emergencies = await emergencyRepository.getAll({ hospitalId });

    const activeIncomingEmergencies = emergencies.filter(
      (e) => !['COMPLETED', 'CANCELLED'].includes(e.status)
    );

    // Compute occupancy metrics
    const beds = hospital.beds || {};
    const totalBeds = (beds.totalGeneral || 0) + (beds.totalIcu || 0);
    const availBeds = (beds.availableGeneral || 0) + (beds.availableIcu || 0);
    const occupancyRate = totalBeds > 0 ? Math.round(((totalBeds - availBeds) / totalBeds) * 100) : 0;

    return {
      hospital: {
        id: hospital.id,
        name: hospital.name,
        verification_status: hospital.verification_status,
        ed_status: hospital.ed_status,
        trauma_level: hospital.trauma_level,
        last_resource_update: hospital.last_resource_update,
      },
      occupancyMetrics: {
        totalBeds,
        availableBeds: availBeds,
        occupancyRatePercent: occupancyRate,
        icuBedsAvailable: beds.availableIcu || 0,
        totalIcuBeds: beds.totalIcu || 0,
        ventilatorsAvailable: beds.availableVentilators || 0,
        totalVentilators: beds.totalVentilators || 0,
      },
      beds: hospital.beds,
      doctorsOnDuty: doctors.filter((d) => d.dutyStatus === 'ON_DUTY'),
      doctorsOnCall: doctors.filter((d) => d.dutyStatus === 'ON_CALL'),
      assignedAmbulances: ambulances,
      activeIncomingEmergencies,
    };
  }

  /**
   * Doctor Dashboard
   */
  async getDoctorDashboard(doctorId, hospitalId) {
    const doctor = await doctorRepository.findById(doctorId);
    if (!doctor) {
      throw { statusCode: 404, message: `Doctor '${doctorId}' not found.` };
    }

    const hospital = await hospitalRepository.findById(hospitalId || doctor.hospitalId);

    let assignedEmergency = null;
    if (doctor.assignedEmergencyId) {
      assignedEmergency = await emergencyRepository.findById(doctor.assignedEmergencyId);
      if (!assignedEmergency) {
        assignedEmergency = await emergencyRepository.findByTicketNumber(doctor.assignedEmergencyId);
      }
    }

    return {
      doctor,
      hospital: hospital
        ? {
            id: hospital.id,
            name: hospital.name,
            ed_status: hospital.ed_status,
          }
        : null,
      assignedEmergency,
      upcomingShifts: doctor.upcomingShifts || [],
    };
  }

  /**
   * Ambulance Operator Dashboard
   */
  async getAmbulanceOperatorDashboard(ambulanceId) {
    const ambulance = await ambulanceRepository.findById(ambulanceId);
    if (!ambulance) {
      throw { statusCode: 404, message: `Ambulance '${ambulanceId}' not found.` };
    }

    let assignedEmergency = null;
    if (ambulance.assignedEmergencyId) {
      assignedEmergency = await emergencyRepository.findById(ambulance.assignedEmergencyId);
    }

    return {
      ambulance,
      activeMission: assignedEmergency,
      trackingMode: 'SIMULATED_DEMO_TRACKING',
      equipmentChecklist: ambulance.equipment || [],
      quickActions: ['ACCEPTED', 'ON_THE_WAY', 'ARRIVED', 'PATIENT_PICKED_UP', 'HOSPITAL_REACHED', 'COMPLETED'],
    };
  }

  /**
   * Super Admin Platform Dashboard
   */
  async getSuperAdminDashboard() {
    const hospitals = await hospitalRepository.getAll();
    const ambulances = await ambulanceRepository.getAll();
    const emergencies = await emergencyRepository.getAll();
    const auditLogs = await auditLogRepository.getAll({ limit: 15 });

    const verifiedHospitals = hospitals.filter((h) => h.verification_status === 'VERIFIED');
    const pendingHospitals = hospitals.filter((h) => h.verification_status === 'PENDING');

    const availableAmbulances = ambulances.filter((a) => a.currentStatus === 'AVAILABLE');
    const onMissionAmbulances = ambulances.filter((a) => a.currentStatus !== 'AVAILABLE');

    const activeEmergencies = emergencies.filter(
      (e) => !['COMPLETED', 'CANCELLED'].includes(e.status)
    );

    return {
      platformKpis: {
        totalHospitals: hospitals.length,
        verifiedHospitalsCount: verifiedHospitals.length,
        pendingVerificationsCount: pendingHospitals.length,
        totalFleetAmbulances: ambulances.length,
        availableAmbulancesCount: availableAmbulances.length,
        onMissionAmbulancesCount: onMissionAmbulances.length,
        activeEmergenciesCount: activeEmergencies.length,
        totalEmergenciesRecorded: emergencies.length,
      },
      pendingVerifications: pendingHospitals,
      activeEmergencies: activeEmergencies.slice(0, 10),
      recentAuditLogs: auditLogs,
    };
  }
}

const dashboardService = new DashboardService();
module.exports = dashboardService;
