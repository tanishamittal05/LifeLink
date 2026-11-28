/**
 * LifeLink - PostgreSQL Token Revocation Repository
 * Persists SHA-256 digests of revoked token JTIs using Prisma ORM.
 * Raw JWT strings are never persisted.
 */

const crypto = require('crypto');
const { prisma } = require('./prismaClient');

function hashTokenIdentifier(tokenOrJti) {
  if (!tokenOrJti) return '';
  return crypto.createHash('sha256').update(String(tokenOrJti)).digest('hex');
}

const postgresTokenRevocationRepository = {
  /**
   * Revoke a token by its jti or token string
   */
  async revoke(tokenOrJti, expiresAt = null, reason = 'LOGOUT', userId = null) {
    const jtiHash = hashTokenIdentifier(tokenOrJti);
    const expiry = expiresAt instanceof Date 
      ? expiresAt 
      : (typeof expiresAt === 'number' ? new Date(expiresAt) : new Date(Date.now() + 24 * 60 * 60 * 1000));

    await prisma.revokedToken.upsert({
      where: { jtiHash },
      create: {
        jtiHash,
        userId: userId || null,
        expiresAt: expiry,
        reason: reason || 'LOGOUT',
      },
      update: {
        expiresAt: expiry,
        reason: reason || 'LOGOUT',
      },
    });

    return true;
  },

  /**
   * Check if a token or jti has been revoked
   */
  async isRevoked(tokenOrJti) {
    if (!tokenOrJti) return false;
    const jtiHash = hashTokenIdentifier(tokenOrJti);

    const record = await prisma.revokedToken.findUnique({
      where: { jtiHash },
    });

    if (!record) return false;

    // Check if entry has naturally expired
    if (record.expiresAt < new Date()) {
      return false;
    }

    return true;
  },

  /**
   * Clear all revoked tokens (for test teardown)
   */
  async clear() {
    await prisma.revokedToken.deleteMany({});
  },

  /**
   * Purge expired revoked token entries
   */
  async purgeExpired() {
    const result = await prisma.revokedToken.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
    return result.count;
  },
};

module.exports = postgresTokenRevocationRepository;
