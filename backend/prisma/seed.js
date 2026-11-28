/**
 * LifeLink - Database Seeding Script
 * Seeds normalized roles, permissions, emergency categories, and fictional prototype hospitals.
 *
 * NOTE: All hospital records seeded here are purely fictional and clearly designated
 * with the [SYNTHETIC DEMO] marker. No synthetic telemetry is associated with real hospitals.
 */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function seed() {
  console.log('[SEED] Starting LifeLink Phase 4 database seeding...');

  // 1. Roles
  const roles = [
    { name: 'USER', description: 'Standard citizen / patient account' },
    { name: 'HOSPITAL_ADMIN', description: 'Institutional administrator for a hospital' },
    { name: 'DOCTOR', description: 'Medical practitioner / physician' },
    { name: 'AMBULANCE_OPERATOR', description: 'Emergency ambulance driver / paramedic' },
    { name: 'SUPER_ADMIN', description: 'Platform-wide administrator with full privileges' },
  ];

  const roleMap = {};
  for (const r of roles) {
    const record = await prisma.role.upsert({
      where: { name: r.name },
      create: r,
      update: { description: r.description },
    });
    roleMap[r.name] = record;
  }
  console.log('[SEED] Seeded 5 standard system roles.');

  // 2. Permissions
  const permissions = [
    // Auth & Identity
    { name: 'auth:profile:read', module: 'Auth', description: 'View user profile' },
    { name: 'auth:profile:write', module: 'Auth', description: 'Update user profile' },
    // Hospital operations
    { name: 'hospitals:read', module: 'Hospital', description: 'View hospital catalog' },
    { name: 'hospitals:profile:edit', module: 'Hospital', description: 'Update hospital information' },
    { name: 'hospitals:beds:update', module: 'Hospital', description: 'Update bed and ICU telemetry' },
    { name: 'hospitals:facilities:update', module: 'Hospital', description: 'Update clinical facility status' },
    { name: 'hospitals:doctors:roster', module: 'Hospital', description: 'Manage doctor shift schedules' },
    // Emergency operations
    { name: 'emergency:create', module: 'Emergency', description: 'Initiate emergency incident' },
    { name: 'emergency:read', module: 'Emergency', description: 'View emergency details' },
    { name: 'emergency:dispatch', module: 'Emergency', description: 'Dispatch ambulance and resources' },
    { name: 'emergency:update_status', module: 'Emergency', description: 'Update emergency lifecycle status' },
    // Ambulance operations
    { name: 'ambulance:telemetry:write', module: 'Ambulance', description: 'Transmit GPS telemetry' },
    { name: 'ambulance:status:update', module: 'Ambulance', description: 'Update vehicle status' },
    // Audit & Admin
    { name: 'audit:logs:read', module: 'Admin', description: 'Inspect compliance audit trails' },
    { name: 'system:verification:manage', module: 'Admin', description: 'Approve or reject hospital verification' },
    // Wildcard
    { name: '*', module: 'System', description: 'Global administrative access' },
  ];

  const permMap = {};
  for (const p of permissions) {
    const record = await prisma.permission.upsert({
      where: { name: p.name },
      create: p,
      update: { description: p.description, module: p.module },
    });
    permMap[p.name] = record;
  }
  console.log(`[SEED] Seeded ${permissions.length} discrete and global permissions.`);

  // 3. Role-Permission Grants
  const roleGrants = {
    USER: ['auth:profile:read', 'auth:profile:write', 'hospitals:read', 'emergency:create', 'emergency:read'],
    HOSPITAL_ADMIN: [
      'auth:profile:read', 'hospitals:read', 'hospitals:profile:edit',
      'hospitals:beds:update', 'hospitals:facilities:update', 'hospitals:doctors:roster',
      'emergency:read', 'emergency:dispatch',
    ],
    DOCTOR: ['auth:profile:read', 'hospitals:read', 'emergency:read', 'emergency:update_status'],
    AMBULANCE_OPERATOR: [
      'auth:profile:read', 'hospitals:read', 'emergency:read',
      'ambulance:telemetry:write', 'ambulance:status:update',
    ],
    SUPER_ADMIN: ['*'],
  };

  for (const [roleName, permList] of Object.entries(roleGrants)) {
    const role = roleMap[roleName];
    for (const permName of permList) {
      const perm = permMap[permName];
      if (role && perm) {
        await prisma.rolePermission.upsert({
          where: {
            roleId_permissionId: { roleId: role.id, permissionId: perm.id },
          },
          create: { roleId: role.id, permissionId: perm.id },
          update: {},
        });
      }
    }
  }
  console.log('[SEED] Seeded normalized role-permission associations.');

  // 4. Emergency Categories
  const categories = [
    { name: 'Cardiac Arrest', severity: 'CRITICAL', description: 'Heart attack, chest pain, cardiac cessation', color: '#EF4444' },
    { name: 'Severe Trauma', severity: 'CRITICAL', description: 'Motor vehicle accident, severe hemorrhage, fall', color: '#DC2626' },
    { name: 'Respiratory Distress', severity: 'CRITICAL', description: 'Severe asthma, choking, anaphylaxis', color: '#F97316' },
    { name: 'Stroke / Neurological', severity: 'URGENT', description: 'Sudden paralysis, speech difficulty, seizure', color: '#EAB308' },
    { name: 'Pediatric Emergency', severity: 'URGENT', description: 'Infant or child high fever, poisoning, trauma', color: '#8B5CF6' },
    { name: 'General Medical', severity: 'NON_URGENT', description: 'Abdominal pain, minor fractures, lacerations', color: '#3B82F6' },
  ];

  for (const c of categories) {
    await prisma.emergencyCategory.upsert({
      where: { name: c.name },
      create: c,
      update: { severity: c.severity, description: c.description },
    });
  }
  console.log('[SEED] Seeded 6 emergency categories.');

  // 5. Purely Fictional Synthetic Prototype Hospitals
  const hospitals = [
    {
      name: 'Metro Lifeline Apex Hospital [SYNTHETIC DEMO]',
      slug: 'metro-lifeline-apex-demo',
      phone: '+91-11-2659-8700',
      emergencyHotline: '+91-11-2659-8701',
      email: 'emergency@metro-lifeline-demo.local',
      address: 'Sector 4, Health City Corridor',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '110029',
      latitude: 28.5672,
      longitude: 77.2100,
      rating: 4.8,
      totalBeds: 500,
      verificationStatus: 'PENDING',
      demoEligibility: true,
      isSyntheticData: true,
      hasEmergencyDepartment: true,
      emergencyStatus: 'OPEN',
      beds: {
        totalGeneral: 350, availableGeneral: 45,
        totalIcu: 80, availableIcu: 12,
        totalNicu: 30, availableNicu: 6,
        totalPicu: 20, availablePicu: 4,
        totalVentilators: 60, availableVentilators: 18,
      },
      facilities: ['TRAUMA_CENTER', 'CATH_LAB', 'CT_SCAN', 'MRI', 'BLOOD_BANK', 'DIALYSIS'],
    },
    {
      name: 'Northern Regional Trauma Institute [SYNTHETIC DEMO]',
      slug: 'northern-regional-trauma-demo',
      phone: '+91-11-2605-9000',
      emergencyHotline: '+91-11-2605-9001',
      email: 'trauma@northern-regional-demo.local',
      address: 'Institutional Area, Phase 2',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '110062',
      latitude: 28.5284,
      longitude: 77.2435,
      rating: 4.6,
      totalBeds: 350,
      verificationStatus: 'PENDING',
      demoEligibility: true,
      isSyntheticData: true,
      hasEmergencyDepartment: true,
      emergencyStatus: 'OPEN',
      beds: {
        totalGeneral: 250, availableGeneral: 32,
        totalIcu: 50, availableIcu: 8,
        totalNicu: 20, availableNicu: 3,
        totalPicu: 15, availablePicu: 2,
        totalVentilators: 40, availableVentilators: 10,
      },
      facilities: ['TRAUMA_CENTER', 'CT_SCAN', 'BLOOD_BANK', 'OPERATION_THEATER'],
    },
    {
      name: 'Capital City Emergency Care [SYNTHETIC DEMO]',
      slug: 'capital-city-emergency-demo',
      phone: '+91-11-2336-5000',
      emergencyHotline: '+91-11-2336-5001',
      email: 'help@capital-emergency-demo.local',
      address: 'Central Boulevard, Connaught Ring',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '110001',
      latitude: 28.6315,
      longitude: 77.2167,
      rating: 4.5,
      totalBeds: 280,
      verificationStatus: 'PENDING',
      demoEligibility: true,
      isSyntheticData: true,
      hasEmergencyDepartment: true,
      emergencyStatus: 'OPEN',
      beds: {
        totalGeneral: 200, availableGeneral: 20,
        totalIcu: 40, availableIcu: 5,
        totalNicu: 15, availableNicu: 2,
        totalPicu: 10, availablePicu: 1,
        totalVentilators: 25, availableVentilators: 7,
      },
      facilities: ['CATH_LAB', 'CT_SCAN', 'BLOOD_BANK', 'DIALYSIS'],
    },
  ];

  for (const h of hospitals) {
    const { beds, facilities, ...hospitalData } = h;
    const createdHosp = await prisma.hospital.upsert({
      where: { slug: h.slug },
      create: {
        ...hospitalData,
        bedAvailability: {
          create: beds,
        },
      },
      update: {
        name: hospitalData.name,
        verificationStatus: hospitalData.verificationStatus,
        demoEligibility: hospitalData.demoEligibility,
        isSyntheticData: hospitalData.isSyntheticData,
        hasEmergencyDepartment: hospitalData.hasEmergencyDepartment,
        emergencyStatus: hospitalData.emergencyStatus,
        latitude: hospitalData.latitude,
        longitude: hospitalData.longitude,
      },
    });

    // Seed facilities
    for (const facType of facilities) {
      await prisma.hospitalFacility.upsert({
        where: {
          hospitalId_facilityType: {
            hospitalId: createdHosp.id,
            facilityType: facType,
          },
        },
        create: {
          hospitalId: createdHosp.id,
          facilityType: facType,
          isOperational: true,
          totalUnits: 2,
          availableUnits: 1,
        },
        update: { isOperational: true },
      });
    }

    // Seed synthetic ambulances
    const ambNumbers = [`AMB-${createdHosp.slug.slice(0, 3).toUpperCase()}-01`, `AMB-${createdHosp.slug.slice(0, 3).toUpperCase()}-02`];
    for (const vNum of ambNumbers) {
      await prisma.ambulance.upsert({
        where: { vehicleNumber: vNum },
        create: {
          vehicleNumber: vNum,
          hospitalId: createdHosp.id,
          type: 'ADVANCED',
          status: 'AVAILABLE',
          latitude: createdHosp.latitude,
          longitude: createdHosp.longitude,
          speed: 0.0,
          heading: 0.0,
        },
        update: {
          hospitalId: createdHosp.id,
          latitude: createdHosp.latitude,
          longitude: createdHosp.longitude,
        },
      });
    }

    // Seed synthetic doctor with overnight shift
    const docLicense = `DOC-${createdHosp.slug.slice(0, 3).toUpperCase()}-99`;
    const now = new Date();
    const shiftStart = new Date(now.getTime() - 2 * 60 * 60 * 1000); // 2 hours ago
    const shiftEnd = new Date(now.getTime() + 6 * 60 * 60 * 1000);   // 6 hours in future (crosses timeline)

    const doc = await prisma.doctor.upsert({
      where: { licenseNumber: docLicense },
      create: {
        hospitalId: createdHosp.id,
        fullName: `Dr. Prototype Specialist (${createdHosp.name.split(' ')[0]})`,
        licenseNumber: docLicense,
        qualification: 'MBBS, MD Emergency Medicine',
        experienceYears: 12,
        specializations: {
          create: [
            { specialtyName: 'Emergency Medicine', isPrimary: true },
            { specialtyName: 'Trauma Surgery', isPrimary: false },
          ],
        },
        availabilities: {
          create: {
            shiftStart,
            shiftEnd,
            isOnDuty: true,
            status: 'AVAILABLE',
          },
        },
      },
      update: {
        hospitalId: createdHosp.id,
      },
    });
  }

  console.log('[SEED] Seeded 3 purely fictional prototype hospitals with beds, facilities, ambulances, and doctor shifts.');
  console.log('[SEED] Seeding completed successfully.');
}

module.exports = { seed };

if (require.main === module) {
  seed()
    .catch((err) => {
      console.error('[SEED] Seeding error:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
