/**
 * LifeLink - PostgreSQL User Repository
 * Implements relational user storage using Prisma ORM.
 */

const { prisma } = require('./prismaClient');

const postgresUserRepository = {
  async findById(id) {
    if (!id) return null;
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        role: true,
        profile: true,
        hospitalStaff: {
          where: { isActive: true },
        },
      },
    });
    if (!user) return null;

    return {
      ...user,
      role: user.role?.name || user.role,
      roleName: user.role?.name,
      activeHospitalId: user.hospitalStaff?.[0]?.hospitalId || null,
    };
  },

  async findByEmail(email) {
    if (!email) return null;
    const lower = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: lower },
      include: {
        role: true,
        profile: true,
        hospitalStaff: {
          where: { isActive: true },
        },
      },
    });
    if (!user) return null;

    return {
      ...user,
      role: user.role?.name || user.role,
      roleName: user.role?.name,
      activeHospitalId: user.hospitalStaff?.[0]?.hospitalId || null,
    };
  },

  async create(userData) {
    // Resolve roleId from role name string if provided
    let roleId = userData.roleId;
    if (!roleId && userData.role) {
      const roleRecord = await prisma.role.findUnique({
        where: { name: userData.role },
      });
      if (roleRecord) {
        roleId = roleRecord.id;
      }
    }

    const created = await prisma.user.create({
      data: {
        id: userData.id || undefined,
        email: userData.email.trim().toLowerCase(),
        passwordHash: userData.passwordHash || userData.password,
        fullName: userData.fullName,
        phone: userData.phone || null,
        roleId: roleId,
        isActive: userData.isActive !== undefined ? userData.isActive : true,
      },
      include: {
        role: true,
        profile: true,
      },
    });

    return {
      ...created,
      role: created.role?.name || created.role,
      roleName: created.role?.name,
    };
  },

  async update(id, updates) {
    const data = { ...updates };
    delete data.id;
    delete data.role; // Don't overwrite role relation directly without roleId

    if (updates.email) {
      data.email = updates.email.trim().toLowerCase();
    }
    if (updates.passwordHash) {
      data.passwordHash = updates.passwordHash;
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      include: {
        role: true,
        profile: true,
      },
    });

    return {
      ...updated,
      role: updated.role?.name || updated.role,
      roleName: updated.role?.name,
    };
  },

  async getAll() {
    const users = await prisma.user.findMany({
      include: {
        role: true,
        profile: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return users.map((u) => ({
      ...u,
      role: u.role?.name || u.role,
      roleName: u.role?.name,
    }));
  },
};

module.exports = postgresUserRepository;
