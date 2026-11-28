/**
 * LifeLink - Token Revocation Repository
 * Dual-mode adapter: routes to in-memory store (default) or PostgreSQL store.
 */

const { store } = require('./inMemoryStore');
const postgresTokenRevocationRepository = require('./postgres/postgresTokenRevocationRepository');

const inMemoryTokenRevocationRepository = {
  async revoke(token, expiresAt = null) {
    store.getRevokedTokens().add(token);
    return true;
  },

  async isRevoked(token) {
    return store.getRevokedTokens().has(token);
  },

  async clear() {
    store.getRevokedTokens().clear();
  },
};

const tokenRevocationRepository = {
  _getRepo() {
    return process.env.DATA_STORE === 'postgres' ? postgresTokenRevocationRepository : inMemoryTokenRevocationRepository;
  },
  async revoke(token, expiresAt = null, reason = 'LOGOUT', userId = null) {
    return this._getRepo().revoke(token, expiresAt, reason, userId);
  },
  async isRevoked(token) {
    return this._getRepo().isRevoked(token);
  },
  async clear() {
    return this._getRepo().clear();
  },
  async purgeExpired() {
    if (this._getRepo().purgeExpired) {
      return this._getRepo().purgeExpired();
    }
  },
};

module.exports = tokenRevocationRepository;
