/**
 * LifeLink - Doctor Repository
 * Dual-mode adapter: routes to in-memory store (default) or PostgreSQL store.
 */

const { store, clone } = require('./inMemoryStore');
const postgresDoctorRepository = require('./postgres/postgresDoctorRepository');

const inMemoryDoctorRepository = {
  async findById(id) {
    const doctor = store.getDoctors().find((d) => d.id === id);
    return doctor ? clone(doctor) : null;
  },

  async findByHospital(hospitalId) {
    const doctors = store.getDoctors().filter((d) => d.hospitalId === hospitalId);
    return clone(doctors);
  },

  async getAll() {
    return clone(store.getDoctors());
  },

  async updateDutyStatus(id, dutyStatus) {
    const doctors = store.getDoctors();
    const index = doctors.findIndex((d) => d.id === id);
    if (index === -1) return null;

    doctors[index].dutyStatus = dutyStatus;
    return clone(doctors[index]);
  },

  async assignEmergency(id, emergencyId) {
    const doctors = store.getDoctors();
    const index = doctors.findIndex((d) => d.id === id);
    if (index === -1) return null;

    doctors[index].assignedEmergencyId = emergencyId;
    return clone(doctors[index]);
  },

  async create(data) {
    const id = data.id || `doc-${Date.now()}`;
    const newDoctor = {
      ...clone(data),
      id,
      is_synthetic_data: true,
    };
    store.getDoctors().push(newDoctor);
    return clone(newDoctor);
  },
};

const doctorRepository = {
  _getRepo() {
    return process.env.DATA_STORE === 'postgres' ? postgresDoctorRepository : inMemoryDoctorRepository;
  },
  async findById(id) {
    return this._getRepo().findById(id);
  },
  async findByHospital(hospitalId) {
    return this._getRepo().findByHospital(hospitalId);
  },
  async getAll() {
    return this._getRepo().getAll();
  },
  async updateDutyStatus(id, dutyStatus) {
    return this._getRepo().updateDutyStatus(id, dutyStatus);
  },
  async assignEmergency(id, emergencyId) {
    return this._getRepo().assignEmergency(id, emergencyId);
  },
  async create(data) {
    return this._getRepo().create(data);
  },
};

module.exports = doctorRepository;
