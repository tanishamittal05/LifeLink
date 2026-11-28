/**
 * LifeLink - Emergency Incident Repository
 * Dual-mode adapter: routes to in-memory store (default) or PostgreSQL store.
 */

const { store, clone } = require('./inMemoryStore');
const postgresEmergencyRepository = require('./postgres/postgresEmergencyRepository');

const inMemoryEmergencyRepository = {
  async findById(id) {
    const item = store.getEmergencies().find((e) => e.id === id);
    return item ? clone(item) : null;
  },

  async findByTicketNumber(ticketNumber) {
    const item = store.getEmergencies().find((e) => e.ticketNumber === ticketNumber);
    return item ? clone(item) : null;
  },

  async create(data) {
    const rand = Math.floor(1000 + Math.random() * 9000);
    const id = data.id || `emg-${Date.now()}-${rand}`;
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const ticketNumber = data.ticketNumber || `EMG-${dateStr}-${rand}`;

    const newEmergency = {
      id,
      ticketNumber,
      callerPhone: data.callerPhone || null,
      callerName: data.callerName || 'Anonymous / Bystander',
      userId: data.userId || null,
      categoryId: data.categoryId || 'other',
      categoryName: data.categoryName || 'Other Emergency',
      location: data.location || {
        address: 'Location unknown - emergency dispatch callback required',
        lat: null,
        lon: null,
        acquisitionMode: 'UNKNOWN',
        hasCoordinates: false,
        isLocationConfirmed: false,
      },
      status: data.status || 'INITIATED',
      hospital: data.hospital || null,
      ambulance: data.ambulance || null,
      doctor: data.doctor || null,
      is_prototype_request: true,
      notes: data.notes || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    store.getEmergencies().unshift(newEmergency);
    return clone(newEmergency);
  },

  async update(id, updates) {
    const emergencies = store.getEmergencies();
    const index = emergencies.findIndex((e) => e.id === id);
    if (index === -1) return null;

    emergencies[index] = {
      ...emergencies[index],
      ...clone(updates),
      updatedAt: new Date().toISOString(),
    };
    return clone(emergencies[index]);
  },

  async updateStatus(id, newStatus, extraData = {}) {
    const emergencies = store.getEmergencies();
    const index = emergencies.findIndex((e) => e.id === id);
    if (index === -1) return null;

    emergencies[index] = {
      ...emergencies[index],
      status: newStatus,
      ...clone(extraData),
      updatedAt: new Date().toISOString(),
    };
    return clone(emergencies[index]);
  },

  async getAll(filters = {}) {
    let list = store.getEmergencies();

    if (filters.status) {
      list = list.filter((e) => e.status === filters.status);
    }
    if (filters.hospitalId) {
      list = list.filter((e) => e.hospital && e.hospital.id === filters.hospitalId);
    }
    if (filters.ambulanceId) {
      list = list.filter((e) => e.ambulance && e.ambulance.id === filters.ambulanceId);
    }
    if (filters.userId) {
      list = list.filter((e) => e.userId === filters.userId);
    }

    return clone(list);
  },
};

const emergencyRepository = {
  _getRepo() {
    return process.env.DATA_STORE === 'postgres' ? postgresEmergencyRepository : inMemoryEmergencyRepository;
  },
  async findById(id) {
    return this._getRepo().findById(id);
  },
  async findByTicketNumber(ticketNumber) {
    return this._getRepo().findByTicketNumber(ticketNumber);
  },
  async create(data) {
    return this._getRepo().create(data);
  },
  async update(id, updates) {
    return this._getRepo().update(id, updates);
  },
  async updateStatus(id, newStatus, extraData = {}) {
    return this._getRepo().updateStatus(id, newStatus, extraData);
  },
  async getAll(filters = {}) {
    return this._getRepo().getAll(filters);
  },
};

module.exports = emergencyRepository;
