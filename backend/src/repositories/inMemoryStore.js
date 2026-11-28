/**
 * LifeLink - In-Memory Datastore
 *
 * NOTE: Phase 3 utilizes an interface-driven in-memory datastore.
 * All data resets when the server restarts.
 * In Phase 4, these repository interfaces will be backed by PostgreSQL.
 */

const {
  SEED_USERS,
  SEED_HOSPITALS,
  SEED_DOCTORS,
  SEED_AMBULANCES,
  SEED_EMERGENCIES,
  SEED_AUDIT_LOGS,
} = require('../utils/seedData');

// Helper to deep clone objects to guarantee data encapsulation
function clone(obj) {
  if (obj === undefined || obj === null) return obj;
  return JSON.parse(JSON.stringify(obj));
}

class InMemoryStore {
  constructor() {
    this.reset();
  }

  reset() {
    this.users = clone(SEED_USERS);
    this.hospitals = clone(SEED_HOSPITALS);
    this.doctors = clone(SEED_DOCTORS);
    this.ambulances = clone(SEED_AMBULANCES);
    this.emergencies = clone(SEED_EMERGENCIES);
    this.auditLogs = clone(SEED_AUDIT_LOGS);
    this.revokedTokens = new Set(); // Stores revoked JWT signatures/tokens
  }

  getUsers() { return this.users; }
  getHospitals() { return this.hospitals; }
  getDoctors() { return this.doctors; }
  getAmbulances() { return this.ambulances; }
  getEmergencies() { return this.emergencies; }
  getAuditLogs() { return this.auditLogs; }
  getRevokedTokens() { return this.revokedTokens; }

  claimAmbulanceForDispatch(ambulanceId, emergencyId) {
    const amb = this.ambulances.find((a) => a.id === ambulanceId);
    if (!amb) return { success: false, reason: 'NOT_FOUND' };
    if (amb.currentStatus !== 'AVAILABLE' || (amb.assignedEmergencyId && amb.assignedEmergencyId !== null)) {
      return { success: false, reason: 'UNAVAILABLE' };
    }
    amb.currentStatus = 'ASSIGNED';
    amb.assignedEmergencyId = emergencyId;
    amb.updatedAt = new Date().toISOString();
    return { success: true, ambulance: clone(amb) };
  }

  rollbackAmbulanceDispatch(ambulanceId, emergencyId) {
    const amb = this.ambulances.find((a) => a.id === ambulanceId);
    if (amb && amb.assignedEmergencyId === emergencyId && amb.currentStatus === 'ASSIGNED') {
      amb.currentStatus = 'AVAILABLE';
      amb.assignedEmergencyId = null;
      amb.routeWaypoints = [];
      amb.updatedAt = new Date().toISOString();
      return { success: true, ambulance: clone(amb) };
    }
    return { success: false, reason: 'NOOP' };
  }
}

const store = new InMemoryStore();

module.exports = {
  store,
  clone,
};
