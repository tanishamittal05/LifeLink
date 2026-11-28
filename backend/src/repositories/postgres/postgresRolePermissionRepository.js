/**
 * LifeLink - PostgreSQL Role & Permission Repository
 * Implements RBAC permission evaluation using normalized Role, Permission, and RolePermission tables.
 */

const { prisma } = require('./prismaClient');

const postgresRolePermissionRepository = {
  async getPermissionsForRole(roleName) {
    if (!roleName) return [];
    const roleRecord = await prisma.role.findUnique({
      where: { name: roleName },
      include: {
        rolePermissions: {
          include: { permission: true },
        },
      },
    });

    if (!roleRecord) return [];
    return roleRecord.rolePermissions.map((rp) => rp.permission.name);
  },

  async hasPermission(roleName, requiredPermission) {
    if (!roleName || !requiredPermission) return false;
    const permissions = await this.getPermissionsForRole(roleName);
    return permissions.includes('*') || permissions.includes(requiredPermission);
  },

  async getAllRoles() {
    return prisma.role.findMany({
      include: {
        rolePermissions: {
          include: { permission: true },
        },
      },
    });
  },

  async getAllPermissions() {
    return prisma.permission.findMany({
      orderBy: { module: 'asc' },
    });
  },
};

module.exports = postgresRolePermissionRepository;
