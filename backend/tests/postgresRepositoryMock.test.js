/**
 * LifeLink - PostgreSQL Repository Unit & Contract Mock Tests (Tier 1 Offline)
 * Validates repository contracts, SHA-256 token hashing, spatial coordinate mappings,
 * and PII redaction using mocked Prisma Client.
 */

const crypto = require('crypto');
const postgresUserRepository = require('../src/repositories/postgres/postgresUserRepository');
const postgresHospitalRepository = require('../src/repositories/postgres/postgresHospitalRepository');
const postgresEmergencyRepository = require('../src/repositories/postgres/postgresEmergencyRepository');
const postgresAmbulanceRepository = require('../src/repositories/postgres/postgresAmbulanceRepository');
const postgresDoctorRepository = require('../src/repositories/postgres/postgresDoctorRepository');
const postgresAuditLogRepository = require('../src/repositories/postgres/postgresAuditLogRepository');
const postgresTokenRevocationRepository = require('../src/repositories/postgres/postgresTokenRevocationRepository');
const postgresRolePermissionRepository = require('../src/repositories/postgres/postgresRolePermissionRepository');
const { prisma } = require('../src/repositories/postgres/prismaClient');

// Mock Prisma Client methods
jest.mock('../src/repositories/postgres/prismaClient', () => {
  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    role: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
    permission: {
      findMany: jest.fn(),
    },
    hospital: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    bedAvailability: {
      upsert: jest.fn(),
    },
    hospitalFacility: {
      upsert: jest.fn(),
    },
    emergencyRequest: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    emergencyCategory: {
      findFirst: jest.fn(),
    },
    ambulance: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    ambulanceLocationHistory: {
      create: jest.fn(),
    },
    doctor: {
      findUnique: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
    },
    doctorAvailability: {
      create: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    revokedToken: {
      upsert: jest.fn(),
      findUnique: jest.fn(),
      deleteMany: jest.fn(),
    },
    $queryRaw: jest.fn(),
    $transaction: jest.fn((input) => {
      if (Array.isArray(input)) {
        return Promise.all(input);
      }
      if (typeof input === 'function') {
        return input(mockPrisma);
      }
      return Promise.resolve(input);
    }),
  };

  return {
    prisma: mockPrisma,
    getPrismaClient: () => mockPrisma,
  };
});

describe('Tier 1: PostgreSQL Repository Contract & Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('1. Token Revocation & SHA-256 Hashing', () => {
    test('hashes JTI with SHA-256 before storage and never persists raw token', async () => {
      const rawJti = 'test-uuid-v4-jti-12345';
      const expectedHash = crypto.createHash('sha256').update(rawJti).digest('hex');

      prisma.revokedToken.upsert.mockResolvedValue({
        id: 'rev-1',
        jtiHash: expectedHash,
        expiresAt: new Date(Date.now() + 3600000),
      });

      await postgresTokenRevocationRepository.revoke(rawJti, Date.now() + 3600000, 'LOGOUT');

      expect(prisma.revokedToken.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { jtiHash: expectedHash },
          create: expect.objectContaining({
            jtiHash: expectedHash,
            reason: 'LOGOUT',
          }),
        })
      );
      // Ensure the raw JTI was NOT passed as jtiHash
      expect(prisma.revokedToken.upsert.mock.calls[0][0].create.jtiHash).not.toBe(rawJti);
    });

    test('isRevoked queries database using SHA-256 digest', async () => {
      const rawJti = 'active-jti-to-check';
      const expectedHash = crypto.createHash('sha256').update(rawJti).digest('hex');

      prisma.revokedToken.findUnique.mockResolvedValue({
        id: 'rev-2',
        jtiHash: expectedHash,
        expiresAt: new Date(Date.now() + 3600000), // Not expired
      });

      const revoked = await postgresTokenRevocationRepository.isRevoked(rawJti);
      expect(revoked).toBe(true);
      expect(prisma.revokedToken.findUnique).toHaveBeenCalledWith({
        where: { jtiHash: expectedHash },
      });
    });

    test('isRevoked returns false if record expired', async () => {
      const rawJti = 'expired-jti';
      const expectedHash = crypto.createHash('sha256').update(rawJti).digest('hex');

      prisma.revokedToken.findUnique.mockResolvedValue({
        id: 'rev-3',
        jtiHash: expectedHash,
        expiresAt: new Date(Date.now() - 60000), // Expired 1 min ago
      });

      const revoked = await postgresTokenRevocationRepository.isRevoked(rawJti);
      expect(revoked).toBe(false);
    });
  });

  describe('2. User Repository with Role Normalization', () => {
    test('normalizes user role relation object into a string', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'usr-1',
        email: 'doc@example.com',
        fullName: 'Dr. Test Physician',
        role: { id: 'role-1', name: 'DOCTOR' },
        hospitalStaff: [{ hospitalId: 'hosp-1', staffRole: 'DOCTOR' }],
      });

      const user = await postgresUserRepository.findById('usr-1');
      expect(user).not.toBeNull();
      expect(user.role).toBe('DOCTOR');
      expect(user.roleName).toBe('DOCTOR');
      expect(user.activeHospitalId).toBe('hosp-1');
    });
  });

  describe('3. Hospital Repository & PostGIS Spatial Queries', () => {
    test('skips PostGIS distance query when caller coordinates are NULL', async () => {
      const results = await postgresHospitalRepository.findNearby(null, null, 50);
      expect(results).toEqual([]);
      expect(prisma.$queryRaw).not.toHaveBeenCalled();
    });

    test('executes PostGIS ST_Distance query when coordinates are provided', async () => {
      prisma.$queryRaw.mockResolvedValue([
        {
          id: 'hosp-1',
          name: 'Metro Lifeline Apex Hospital [SYNTHETIC DEMO]',
          distance_km: 4.25,
        },
      ]);

      const results = await postgresHospitalRepository.findNearby(77.21, 28.56, 25, true);
      expect(results.length).toBe(1);
      expect(results[0].distance_km).toBe(4.25);
      expect(prisma.$queryRaw).toHaveBeenCalled();
    });

    test('formats hospital provenance banner and synthetic disclaimer', async () => {
      prisma.hospital.findUnique.mockResolvedValue({
        id: 'hosp-demo-1',
        name: 'Metro Lifeline Apex Hospital [SYNTHETIC DEMO]',
        slug: 'metro-demo',
        verificationStatus: 'PENDING',
        demoEligibility: true,
        isSyntheticData: true,
        emergencyStatus: 'OPEN',
        hasEmergencyDepartment: true,
        phone: '1234567890',
        rating: 4.5,
        totalBeds: 200,
        bedAvailability: {
          totalGeneral: 150, availableGeneral: 20,
          totalIcu: 30, availableIcu: 5,
          totalVentilators: 20, availableVentilators: 4,
          lastUpdated: new Date(),
        },
      });

      const hospital = await postgresHospitalRepository.findById('hosp-demo-1');
      expect(hospital.provenance).toBeDefined();
      expect(hospital.provenance.isSyntheticData).toBe(true);
      expect(hospital.provenance.provenanceBadge).toBe('SYNTHETIC_PROTOTYPE_DATA');
      expect(hospital.provenance.disclaimer).toContain('CRITICAL WARNING: SYNTHETIC DEMO DATA');
    });
  });

  describe('4. Audit Log Repository PII Redaction', () => {
    test('sanitizes and redacts passwords, tokens, and secrets before persistence', async () => {
      prisma.auditLog.create.mockImplementation((args) => Promise.resolve({
        id: 'log-1',
        timestamp: new Date(),
        actorUserId: args.data.actorUserId,
        actorRole: args.data.actorRole,
        action: args.data.action,
        resourceType: args.data.resourceType,
        resourceId: args.data.resourceId,
        ipAddress: args.data.ipAddress,
        sanitizedSummary: args.data.sanitizedSummary,
        status: args.data.status,
      }));

      await postgresAuditLogRepository.create({
        userId: 'usr-admin',
        role: 'SUPER_ADMIN',
        action: 'USER_LOGIN',
        details: {
          email: 'admin@example.com',
          password: 'SuperSecretPassword123!',
          jwt: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
          session: 'ok',
        },
      });

      expect(prisma.auditLog.create).toHaveBeenCalled();
      const savedSummary = prisma.auditLog.create.mock.calls[0][0].data.sanitizedSummary;
      expect(savedSummary).toContain('"password":"[REDACTED]"');
      expect(savedSummary).toContain('"jwt":"[REDACTED]"');
      expect(savedSummary).not.toContain('SuperSecretPassword123!');
    });
  });

  describe('5. Role & Permission RBAC Evaluation', () => {
    test('correctly evaluates explicit permissions and wildcards', async () => {
      prisma.role.findUnique.mockResolvedValue({
        id: 'role-admin',
        name: 'SUPER_ADMIN',
        rolePermissions: [
          { permission: { name: '*' } },
        ],
      });

      const hasWildcard = await postgresRolePermissionRepository.hasPermission('SUPER_ADMIN', 'any:custom:action');
      expect(hasWildcard).toBe(true);

      prisma.role.findUnique.mockResolvedValueOnce({
        id: 'role-doc',
        name: 'DOCTOR',
        rolePermissions: [
          { permission: { name: 'emergency:read' } },
        ],
      });

      const docCanRead = await postgresRolePermissionRepository.hasPermission('DOCTOR', 'emergency:read');
      expect(docCanRead).toBe(true);

      prisma.role.findUnique.mockResolvedValueOnce({
        id: 'role-doc',
        name: 'DOCTOR',
        rolePermissions: [
          { permission: { name: 'emergency:read' } },
        ],
      });

      const docCanDispatch = await postgresRolePermissionRepository.hasPermission('DOCTOR', 'emergency:dispatch');
      expect(docCanDispatch).toBe(false);
    });
  });

  describe('6. Multi-Write Atomic Transactions', () => {
    test('ambulanceRepository.updateLocation wraps ambulance update and telemetry history in prisma.$transaction', async () => {
      const mockUpdated = {
        id: 'amb-1',
        vehicleNumber: 'AMB-101',
        hospitalId: 'hosp-1',
        operatorUserId: 'usr-op',
        type: 'ADVANCED',
        status: 'DISPATCHED',
        latitude: 28.56,
        longitude: 77.21,
        heading: 90,
        speed: 45,
        hospital: { name: 'Metro Apex' },
      };

      prisma.$transaction.mockResolvedValueOnce([mockUpdated, { id: 'hist-1' }]);

      const result = await postgresAmbulanceRepository.updateLocation('amb-1', {
        lat: 28.56,
        lon: 77.21,
        headingDeg: 90,
        speedKmh: 45,
      });

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(result.id).toBe('amb-1');
      expect(result.currentStatus).toBe('DISPATCHED');
    });

    test('hospitalRepository.updateFacilities wraps facility upserts in prisma.$transaction', async () => {
      prisma.$transaction.mockResolvedValueOnce([]);
      prisma.hospital.findUnique.mockResolvedValueOnce({
        id: 'hosp-1',
        name: 'Metro Apex',
        slug: 'metro-apex',
        verificationStatus: 'VERIFIED',
        demoEligibility: false,
        isSyntheticData: false,
        emergencyStatus: 'OPEN',
        facilities: [
          { facilityType: 'ICU', isOperational: true, availableUnits: 10 },
        ],
      });

      await postgresHospitalRepository.updateFacilities('hosp-1', [
        { facilityType: 'ICU', isOperational: true, availableUnits: 10 },
      ]);

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    });
  });

  describe('7. Fail-Closed Error Propagation (No Mock Data Fallback on DB Failure)', () => {
    test('hospitalRepository.findById throws database errors instead of returning fallback mock data', async () => {
      const dbError = new Error('P2024: Timed out fetching a new connection from the connection pool');
      prisma.hospital.findUnique.mockRejectedValueOnce(dbError);

      await expect(postgresHospitalRepository.findById('hosp-nonexistent'))
        .rejects.toThrow('Timed out fetching a new connection');
    });

    test('userRepository.findByEmail throws database errors instead of returning fallback mock data', async () => {
      const dbError = new Error('P1001: Can\'t reach database server at localhost:5432');
      prisma.user.findUnique.mockRejectedValueOnce(dbError);

      await expect(postgresUserRepository.findByEmail('test@example.com'))
        .rejects.toThrow('Can\'t reach database server');
    });
  });
});

