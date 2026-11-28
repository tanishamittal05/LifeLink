/**
 * LifeLink - Audit Log Repository
 * Dual-mode adapter: routes to in-memory store (default) or PostgreSQL store.
 */

const { store, clone } = require('./inMemoryStore');
const postgresAuditLogRepository = require('./postgres/postgresAuditLogRepository');

const inMemoryAuditLogRepository = {
  async create(entry) {
    const id = `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newLog = {
      id,
      timestamp: new Date().toISOString(),
      userId: entry.userId || 'SYSTEM',
      userName: entry.userName || 'Anonymous',
      role: entry.role || 'UNAUTHENTICATED',
      action: entry.action || 'UNKNOWN_ACTION',
      resourceType: entry.resourceType || 'GENERAL',
      resourceId: entry.resourceId || 'N/A',
      details: entry.details || '',
      ipAddress: entry.ipAddress || '127.0.0.1',
    };
    store.getAuditLogs().unshift(newLog);
    return clone(newLog);
  },

  async getAll(filters = {}) {
    let list = store.getAuditLogs();

    if (filters.userId) {
      list = list.filter((l) => l.userId === filters.userId);
    }
    if (filters.action) {
      list = list.filter((l) => l.action === filters.action);
    }
    if (filters.resourceType) {
      list = list.filter((l) => l.resourceType === filters.resourceType);
    }

    const limit = filters.limit ? parseInt(filters.limit, 10) : 100;
    return clone(list.slice(0, limit));
  },
};

const auditLogRepository = {
  _getRepo() {
    return process.env.DATA_STORE === 'postgres' ? postgresAuditLogRepository : inMemoryAuditLogRepository;
  },
  async create(entry) {
    return this._getRepo().create(entry);
  },
  async getAll(filters = {}) {
    return this._getRepo().getAll(filters);
  },
};

module.exports = auditLogRepository;
