/**
 * LifeLink - PostgreSQL Prisma Client Singleton
 * Initialized for runtime application usage via APP_DATABASE_URL (least privilege).
 */

const { PrismaClient } = require('@prisma/client');

let prismaInstance = null;

function getPrismaClient(customConfig = {}) {
  if (!prismaInstance) {
    prismaInstance = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
      ...customConfig,
    });
  }
  return prismaInstance;
}

module.exports = {
  getPrismaClient,
  get prisma() {
    return getPrismaClient();
  },
};
