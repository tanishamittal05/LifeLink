/**
 * LifeLink - Hospital Repository
 * Dual-mode adapter: routes to in-memory store (default) or PostgreSQL store.
 */

const { store, clone } = require('./inMemoryStore');
const postgresHospitalRepository = require('./postgres/postgresHospitalRepository');

const inMemoryHospitalRepository = {
  async findById(id) {
    const hospital = store.getHospitals().find((h) => h.id === id);
    return hospital ? clone(hospital) : null;
  },

  async getAll(filters = {}) {
    let list = store.getHospitals();

    if (filters.verification_status) {
      list = list.filter((h) => h.verification_status === filters.verification_status);
    }
    if (filters.ed_status) {
      list = list.filter((h) => h.ed_status === filters.ed_status);
    }
    if (filters.city) {
      list = list.filter((h) => h.city.toLowerCase() === filters.city.toLowerCase());
    }

    return clone(list);
  },

  async updateBeds(id, bedUpdates) {
    const hospitals = store.getHospitals();
    const index = hospitals.findIndex((h) => h.id === id);
    if (index === -1) return null;

    hospitals[index].beds = {
      ...hospitals[index].beds,
      ...clone(bedUpdates),
    };
    hospitals[index].last_resource_update = new Date().toISOString();

    return clone(hospitals[index]);
  },

  async updateEdStatus(id, edStatus) {
    const hospitals = store.getHospitals();
    const index = hospitals.findIndex((h) => h.id === id);
    if (index === -1) return null;

    hospitals[index].ed_status = edStatus;
    hospitals[index].last_resource_update = new Date().toISOString();

    return clone(hospitals[index]);
  },

  async updateVerification(id, verificationStatus) {
    const hospitals = store.getHospitals();
    const index = hospitals.findIndex((h) => h.id === id);
    if (index === -1) return null;

    hospitals[index].verification_status = verificationStatus;
    return clone(hospitals[index]);
  },

  async updateFacilities(id, facilities) {
    const hospitals = store.getHospitals();
    const index = hospitals.findIndex((h) => h.id === id);
    if (index === -1) return null;

    hospitals[index].facilities = clone(facilities);
    hospitals[index].last_resource_update = new Date().toISOString();

    return clone(hospitals[index]);
  },

  async create(data) {
    const id = data.id || `hosp-${Date.now()}`;
    const newHospital = {
      ...clone(data),
      id,
      is_synthetic_data: true,
      last_resource_update: new Date().toISOString(),
    };
    store.getHospitals().push(newHospital);
    return clone(newHospital);
  },
};

const hospitalRepository = {
  _getRepo() {
    return process.env.DATA_STORE === 'postgres' ? postgresHospitalRepository : inMemoryHospitalRepository;
  },
  async findById(id) {
    return this._getRepo().findById(id);
  },
  async getAll(filters = {}) {
    return this._getRepo().getAll(filters);
  },
  async updateBeds(id, bedUpdates) {
    return this._getRepo().updateBeds(id, bedUpdates);
  },
  async updateEdStatus(id, edStatus) {
    return this._getRepo().updateEdStatus(id, edStatus);
  },
  async updateVerification(id, verificationStatus) {
    return this._getRepo().updateVerification(id, verificationStatus);
  },
  async updateFacilities(id, facilities) {
    return this._getRepo().updateFacilities(id, facilities);
  },
  async create(data) {
    return this._getRepo().create(data);
  },
  async findNearby(lon, lat, radiusKm, isDemoMode) {
    if (this._getRepo().findNearby) {
      return this._getRepo().findNearby(lon, lat, radiusKm, isDemoMode);
    }
    return [];
  },
};

module.exports = hospitalRepository;
