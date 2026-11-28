/**
 * LifeLink - Hospital Service (Module 3 & 4)
 * Orchestrates hospital directory, Two-Stage ranking, bed telemetry, and institutional verification.
 */

const hospitalRepository = require('../repositories/hospitalRepository');
const rankingService = require('./rankingService');
const auditLogRepository = require('../repositories/auditLogRepository');
const { emitSocketEvent } = require('../socket/socketManager');

class HospitalService {
  async getAll(filters = {}) {
    return hospitalRepository.getAll(filters);
  }

  async getById(id) {
    const hospital = await hospitalRepository.findById(id);
    if (!hospital) {
      throw { statusCode: 404, message: `Hospital with ID '${id}' not found.` };
    }
    return hospital;
  }

  /**
   * Two-Stage MCDA Ranking of hospitals based on location and clinical category
   */
  async getRanked(userLocation, categoryId) {
    const allHospitals = await hospitalRepository.getAll();
    return rankingService.rankHospitals(allHospitals, userLocation, categoryId);
  }

  /**
   * Multi-Hospital Comparison by IDs
   */
  async compare(hospitalIds = []) {
    if (!Array.isArray(hospitalIds) || hospitalIds.length === 0) {
      throw { statusCode: 400, message: 'Please provide an array of hospital IDs to compare.' };
    }
    const all = await hospitalRepository.getAll();
    return all.filter((h) => hospitalIds.includes(h.id));
  }

  /**
   * Update Bed Telemetry (Hospital Admin or Super Admin)
   */
  async updateBeds(hospitalId, bedUpdates, user, ipAddress = '127.0.0.1') {
    // RBAC check: only admin of this hospital or Super Admin
    if (user.role !== 'SUPER_ADMIN' && user.hospitalId !== hospitalId) {
      throw {
        statusCode: 403,
        message: 'Forbidden: You can only update bed inventory for your assigned hospital.',
      };
    }

    const updated = await hospitalRepository.updateBeds(hospitalId, bedUpdates);
    if (!updated) {
      throw { statusCode: 404, message: `Hospital with ID '${hospitalId}' not found.` };
    }

    // Real-time broadcast
    emitSocketEvent(`hospital_${hospitalId}`, 'hospital_beds_updated', updated);
    emitSocketEvent('admin_feed', 'hospital_telemetry_updated', {
      hospitalId,
      name: updated.name,
      beds: updated.beds,
    });

    await auditLogRepository.create({
      userId: user.id,
      userName: user.fullName,
      role: user.role,
      action: 'UPDATE_BED_INVENTORY',
      resourceType: 'HOSPITAL',
      resourceId: hospitalId,
      details: `Bed telemetry updated by ${user.fullName}`,
      ipAddress,
    });

    return updated;
  }

  /**
   * Toggle Emergency Department Status (Open, Critical Capacity, On Diversion)
   */
  async updateEdStatus(hospitalId, edStatus, user, ipAddress = '127.0.0.1') {
    if (user.role !== 'SUPER_ADMIN' && user.hospitalId !== hospitalId) {
      throw {
        statusCode: 403,
        message: 'Forbidden: You can only update ED status for your assigned hospital.',
      };
    }

    const updated = await hospitalRepository.updateEdStatus(hospitalId, edStatus);
    if (!updated) {
      throw { statusCode: 404, message: `Hospital with ID '${hospitalId}' not found.` };
    }

    emitSocketEvent(`hospital_${hospitalId}`, 'hospital_ed_status_updated', updated);
    emitSocketEvent('admin_feed', 'hospital_ed_status_updated', {
      hospitalId,
      name: updated.name,
      ed_status: updated.ed_status,
    });

    await auditLogRepository.create({
      userId: user.id,
      userName: user.fullName,
      role: user.role,
      action: 'UPDATE_ED_STATUS',
      resourceType: 'HOSPITAL',
      resourceId: hospitalId,
      details: `ED status changed to ${edStatus} by ${user.fullName}`,
      ipAddress,
    });

    return updated;
  }

  /**
   * Verify or Reject Hospital Registration (Strictly Super Admin)
   */
  async updateVerification(hospitalId, verificationStatus, user, ipAddress = '127.0.0.1') {
    if (user.role !== 'SUPER_ADMIN') {
      throw {
        statusCode: 403,
        message: 'Forbidden: Only SUPER_ADMIN can verify or reject healthcare institutions.',
      };
    }

    const updated = await hospitalRepository.updateVerification(hospitalId, verificationStatus);
    if (!updated) {
      throw { statusCode: 404, message: `Hospital with ID '${hospitalId}' not found.` };
    }

    emitSocketEvent(`hospital_${hospitalId}`, 'hospital_verification_updated', updated);
    emitSocketEvent('admin_feed', 'hospital_verification_updated', {
      hospitalId,
      name: updated.name,
      verification_status: updated.verification_status,
    });

    await auditLogRepository.create({
      userId: user.id,
      userName: user.fullName,
      role: user.role,
      action: 'VERIFY_HOSPITAL',
      resourceType: 'HOSPITAL',
      resourceId: hospitalId,
      details: `Verification status updated to ${verificationStatus} by Super Admin`,
      ipAddress,
    });

    return updated;
  }
}

const hospitalService = new HospitalService();
module.exports = hospitalService;
