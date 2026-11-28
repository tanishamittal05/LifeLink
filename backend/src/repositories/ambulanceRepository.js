/**
 * LifeLink - Ambulance Repository
 * Dual-mode adapter: routes to in-memory store (default) or PostgreSQL store.
 */

const { store, clone } = require('./inMemoryStore');
const postgresAmbulanceRepository = require('./postgres/postgresAmbulanceRepository');

const inMemoryAmbulanceRepository = {
  async findById(id) {
    const amb = store.getAmbulances().find((a) => a.id === id);
    return amb ? clone(amb) : null;
  },

  async getAll(filters = {}) {
    let list = store.getAmbulances();

    if (filters.status) {
      list = list.filter((a) => a.currentStatus === filters.status);
    }
    if (filters.hospitalId) {
      list = list.filter((a) => a.hospitalId === filters.hospitalId);
    }
    if (filters.ambulanceType) {
      list = list.filter((a) => a.ambulanceType === filters.ambulanceType);
    }

    return clone(list);
  },

  async updateStatus(id, status, extraData = {}) {
    const ambulances = store.getAmbulances();
    const index = ambulances.findIndex((a) => a.id === id);
    if (index === -1) return null;

    ambulances[index] = {
      ...ambulances[index],
      currentStatus: status,
      ...clone(extraData),
      updatedAt: new Date().toISOString(),
    };
    return clone(ambulances[index]);
  },

  async updateLocation(id, location, headingDeg = null, speedKmh = null) {
    const ambulances = store.getAmbulances();
    const index = ambulances.findIndex((a) => a.id === id);
    if (index === -1) return null;

    ambulances[index].currentLocation = clone(location);
    if (headingDeg !== null) ambulances[index].headingDeg = headingDeg;
    if (speedKmh !== null) ambulances[index].speedKmh = speedKmh;
    ambulances[index].updatedAt = new Date().toISOString();

    return clone(ambulances[index]);
  },

  async findAvailable(ambulanceType = null, hospitalId = null) {
    let list = store.getAmbulances().filter((a) => a.currentStatus === 'AVAILABLE');

    if (ambulanceType) {
      list = list.filter((a) => a.ambulanceType === ambulanceType);
    }
    if (hospitalId) {
      list = list.filter((a) => a.hospitalId === hospitalId);
    }

    return clone(list);
  },

  async create(data) {
    const id = data.id || `amb-${Date.now()}`;
    const newAmbulance = {
      ...clone(data),
      id,
      trackingSource: 'SIMULATED_DEMO_TRACKING',
      is_synthetic_data: true,
      createdAt: new Date().toISOString(),
    };
    store.getAmbulances().push(newAmbulance);
    return clone(newAmbulance);
  },

  async claimForDispatch(ambulanceId, emergencyId) {
    return store.claimAmbulanceForDispatch(ambulanceId, emergencyId);
  },

  async rollbackDispatch(ambulanceId, emergencyId) {
    return store.rollbackAmbulanceDispatch(ambulanceId, emergencyId);
  },
};

const ambulanceRepository = {
  _getRepo() {
    return process.env.DATA_STORE === 'postgres' ? postgresAmbulanceRepository : inMemoryAmbulanceRepository;
  },
  async findById(id) {
    return this._getRepo().findById(id);
  },
  async getAll(filters = {}) {
    return this._getRepo().getAll(filters);
  },
  async updateStatus(id, status, extraData = {}) {
    return this._getRepo().updateStatus(id, status, extraData);
  },
  async updateLocation(id, location, headingDeg = null, speedKmh = null) {
    return this._getRepo().updateLocation(id, location, headingDeg, speedKmh);
  },
  async findAvailable(ambulanceType = null, hospitalId = null) {
    return this._getRepo().findAvailable(ambulanceType, hospitalId);
  },
  async create(data) {
    return this._getRepo().create(data);
  },
  async claimForDispatch(ambulanceId, emergencyId) {
    return this._getRepo().claimForDispatch(ambulanceId, emergencyId);
  },
  async rollbackDispatch(ambulanceId, emergencyId) {
    return this._getRepo().rollbackDispatch(ambulanceId, emergencyId);
  },
};

module.exports = ambulanceRepository;
