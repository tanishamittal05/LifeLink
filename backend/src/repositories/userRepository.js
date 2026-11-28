/**
 * LifeLink - User Repository
 * Dual-mode adapter: routes to in-memory store (default) or PostgreSQL store.
 */

const { store, clone } = require('./inMemoryStore');
const postgresUserRepository = require('./postgres/postgresUserRepository');

const inMemoryUserRepository = {
  async findById(id) {
    const user = store.getUsers().find((u) => u.id === id);
    return user ? clone(user) : null;
  },

  async findByEmail(email) {
    if (!email) return null;
    const lower = email.trim().toLowerCase();
    const user = store.getUsers().find((u) => u.email.toLowerCase() === lower);
    return user ? clone(user) : null;
  },

  async create(userData) {
    const id = userData.id || `usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newUser = {
      ...clone(userData),
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.getUsers().push(newUser);
    return clone(newUser);
  },

  async update(id, updates) {
    const users = store.getUsers();
    const index = users.findIndex((u) => u.id === id);
    if (index === -1) return null;

    users[index] = {
      ...users[index],
      ...clone(updates),
      updatedAt: new Date().toISOString(),
    };
    return clone(users[index]);
  },

  async getAll() {
    return clone(store.getUsers());
  },
};

const userRepository = {
  _getRepo() {
    return process.env.DATA_STORE === 'postgres' ? postgresUserRepository : inMemoryUserRepository;
  },
  async findById(id) {
    return this._getRepo().findById(id);
  },
  async findByEmail(email) {
    return this._getRepo().findByEmail(email);
  },
  async create(userData) {
    return this._getRepo().create(userData);
  },
  async update(id, updates) {
    return this._getRepo().update(id, updates);
  },
  async getAll() {
    return this._getRepo().getAll();
  },
};

module.exports = userRepository;
