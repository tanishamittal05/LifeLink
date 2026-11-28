/**
 * LifeLink - PostgreSQL Audit Log Repository
 * Implements append-only security and operational audit logging using Prisma ORM.
 */

const { prisma } = require('./prismaClient');

const SENSITIVE_KEYS = new Set([
  'password', 'passwordhash', 'token', 'jwt', 'secret',
  'authorization', 'jti', 'guestaccesstoken', 'accesstoken', 'apikey'
]);

function redactDetails(details) {
  if (!details) return '';
  if (typeof details === 'string') {
    return details.replace(/(password|token|secret|jti|jwt)=["']?[^"'\s&]+["']?/gi, '$1=[REDACTED]');
  }
  if (typeof details === 'object') {
    const sanitized = {};
    for (const [key, value] of Object.entries(details)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        sanitized[key] = '[REDACTED]';
      } else if (typeof value === 'object' && value !== null) {
        sanitized[key] = redactDetails(value);
      } else {
        sanitized[key] = value;
      }
    }
    return JSON.stringify(sanitized);
  }
  return String(details);
}

const postgresAuditLogRepository = {
  async create(entry) {
    const sanitizedSummary = redactDetails(entry.details || entry.sanitizedSummary || '');

    const created = await prisma.auditLog.create({
      data: {
        actorUserId: entry.userId && entry.userId !== 'SYSTEM' ? entry.userId : null,
        actorRole: entry.role || 'UNAUTHENTICATED',
        action: entry.action || 'UNKNOWN_ACTION',
        resourceType: entry.resourceType || 'GENERAL',
        resourceId: entry.resourceId ? String(entry.resourceId) : 'N/A',
        ipAddress: entry.ipAddress || '127.0.0.1',
        sanitizedSummary: sanitizedSummary,
        status: entry.status || 'SUCCESS',
      },
    });

    return {
      id: created.id,
      timestamp: created.timestamp.toISOString(),
      userId: created.actorUserId || 'SYSTEM',
      userName: entry.userName || 'Anonymous',
      role: created.actorRole,
      action: created.action,
      resourceType: created.resourceType,
      resourceId: created.resourceId,
      details: created.sanitizedSummary,
      ipAddress: created.ipAddress,
      status: created.status,
    };
  },

  async getAll(filters = {}) {
    const where = {};
    if (filters.userId && filters.userId !== 'SYSTEM') where.actorUserId = filters.userId;
    if (filters.action) where.action = filters.action;
    if (filters.resourceType) where.resourceType = filters.resourceType;

    const limit = filters.limit ? parseInt(filters.limit, 10) : 100;

    const list = await prisma.auditLog.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: limit,
    });

    return list.map((l) => ({
      id: l.id,
      timestamp: l.timestamp.toISOString(),
      userId: l.actorUserId || 'SYSTEM',
      userName: 'Actor',
      role: l.actorRole,
      action: l.action,
      resourceType: l.resourceType,
      resourceId: l.resourceId,
      details: l.sanitizedSummary,
      ipAddress: l.ipAddress,
      status: l.status,
    }));
  },
};

module.exports = postgresAuditLogRepository;
