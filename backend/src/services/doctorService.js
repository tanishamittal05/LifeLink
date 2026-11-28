/**
 * LifeLink - Doctor Roster & Duty Service (Module 5)
 * Manages clinical duty status, specialty rosters, and emergency surgeon assignments.
 */

const doctorRepository = require('../repositories/doctorRepository');
const hospitalRepository = require('../repositories/hospitalRepository');
const auditLogRepository = require('../repositories/auditLogRepository');
const { emitSocketEvent } = require('../socket/socketManager');

class DoctorService {
  async getAll() {
    return doctorRepository.getAll();
  }

  async getById(id) {
    const doc = await doctorRepository.findById(id);
    if (!doc) {
      throw { statusCode: 404, message: `Doctor with ID '${id}' not found.` };
    }
    return doc;
  }

  async getByHospital(hospitalId) {
    return doctorRepository.findByHospital(hospitalId);
  }

  async updateDutyStatus(doctorId, dutyStatus, user, ipAddress = '127.0.0.1') {
    const doc = await doctorRepository.findById(doctorId);
    if (!doc) {
      throw { statusCode: 404, message: `Doctor with ID '${doctorId}' not found.` };
    }

    // RBAC: Doctor themselves, their hospital admin, or super admin
    const isSelf = user.role === 'DOCTOR' && user.doctorId === doctorId;
    const isHospitalAdmin = user.role === 'HOSPITAL_ADMIN' && user.hospitalId === doc.hospitalId;
    const isSuperAdmin = user.role === 'SUPER_ADMIN';

    if (!isSelf && !isHospitalAdmin && !isSuperAdmin) {
      throw {
        statusCode: 403,
        message: 'Forbidden: You do not have permission to change this doctor\'s duty status.',
      };
    }

    const updated = await doctorRepository.updateDutyStatus(doctorId, dutyStatus);

    emitSocketEvent(`hospital_${doc.hospitalId}`, 'doctor_duty_updated', updated);

    await auditLogRepository.create({
      userId: user.id,
      userName: user.fullName,
      role: user.role,
      action: 'UPDATE_DOCTOR_DUTY',
      resourceType: 'DOCTOR',
      resourceId: doctorId,
      details: `Duty status updated to ${dutyStatus} by ${user.fullName}`,
      ipAddress,
    });

    return updated;
  }

  /**
   * Add a doctor to hospital roster (HOSPITAL_ADMIN of that hospital or SUPER_ADMIN)
   */
  async createDoctor(data, user, ipAddress = '127.0.0.1') {
    if (!data.name || !data.specialty) {
      throw { statusCode: 400, message: 'Doctor name and specialty are required.' };
    }

    const hospitalId = user.role === 'SUPER_ADMIN' ? (data.hospitalId || user.hospitalId) : user.hospitalId;
    if (!hospitalId) {
      throw { statusCode: 400, message: 'Hospital ID is required.' };
    }

    // Verify hospital exists
    const hospital = await hospitalRepository.findById(hospitalId);
    if (!hospital) {
      throw { statusCode: 404, message: `Hospital with ID '${hospitalId}' not found.` };
    }

    // RBAC check: HOSPITAL_ADMIN cannot add doctors to other hospitals
    if (user.role === 'HOSPITAL_ADMIN' && user.hospitalId !== hospitalId) {
      throw { statusCode: 403, message: 'Forbidden: You can only add doctors to your assigned hospital.' };
    }

    const newDoctor = await doctorRepository.create({
      name: data.name,
      specialty: data.specialty,
      department: data.department || data.specialty,
      hospitalId,
      hospitalName: hospital.name,
      dutyStatus: data.dutyStatus || 'OFF_DUTY',
      phone: data.phone || null,
      email: data.email || null,
      avatar: data.avatar || null,
      qualifications: data.qualifications || 'MBBS, MD',
      experienceYears: data.experienceYears || 5,
    });

    await auditLogRepository.create({
      userId: user.id,
      userName: user.fullName,
      role: user.role,
      action: 'CREATE_DOCTOR',
      resourceType: 'DOCTOR',
      resourceId: newDoctor.id,
      details: `Doctor ${newDoctor.name} added to roster for ${hospital.name} by ${user.fullName}`,
      ipAddress,
    });

    emitSocketEvent(`hospital_${hospitalId}`, 'doctor_added', newDoctor);

    return newDoctor;
  }
}

const doctorService = new DoctorService();
module.exports = doctorService;
