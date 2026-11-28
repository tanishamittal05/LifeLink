/**
 * LifeLink - PostgreSQL Hospital Repository
 * Implements relational and PostGIS spatial storage for hospitals.
 */

const { prisma } = require('./prismaClient');

const postgresHospitalRepository = {
  async findById(id) {
    if (!id) return null;
    const hospital = await prisma.hospital.findUnique({
      where: { id },
      include: {
        bedAvailability: true,
        facilities: true,
        departments: true,
        staff: {
          where: { isActive: true },
          include: { user: true },
        },
      },
    });
    if (!hospital) return null;

    return this._formatHospital(hospital);
  },

  async getAll(filters = {}) {
    const where = {};

    if (filters.verification_status) {
      where.verificationStatus = filters.verification_status;
    }
    if (filters.ed_status) {
      where.emergencyStatus = filters.ed_status;
    }
    if (filters.city) {
      where.city = { equals: filters.city, mode: 'insensitive' };
    }
    if (filters.isSyntheticData !== undefined) {
      where.isSyntheticData = filters.isSyntheticData;
    }

    const hospitals = await prisma.hospital.findMany({
      where,
      include: {
        bedAvailability: true,
        facilities: true,
        departments: true,
      },
      orderBy: { rating: 'desc' },
    });

    return hospitals.map((h) => this._formatHospital(h));
  },

  async updateBeds(id, bedUpdates) {
    const existing = await prisma.hospital.findUnique({ where: { id } });
    if (!existing) return null;

    const data = {};
    if (bedUpdates.general !== undefined) {
      data.availableGeneral = bedUpdates.general.available ?? bedUpdates.general;
      if (bedUpdates.general.total !== undefined) data.totalGeneral = bedUpdates.general.total;
    }
    if (bedUpdates.icu !== undefined) {
      data.availableIcu = bedUpdates.icu.available ?? bedUpdates.icu;
      if (bedUpdates.icu.total !== undefined) data.totalIcu = bedUpdates.icu.total;
    }
    if (bedUpdates.ventilators !== undefined) {
      data.availableVentilators = bedUpdates.ventilators.available ?? bedUpdates.ventilators;
      if (bedUpdates.ventilators.total !== undefined) data.totalVentilators = bedUpdates.ventilators.total;
    }

    await prisma.bedAvailability.upsert({
      where: { hospitalId: id },
      create: {
        hospitalId: id,
        ...data,
      },
      update: data,
    });

    return this.findById(id);
  },

  async updateEdStatus(id, edStatus) {
    await prisma.hospital.update({
      where: { id },
      data: { emergencyStatus: edStatus },
    });
    return this.findById(id);
  },

  async updateVerification(id, verificationStatus) {
    await prisma.hospital.update({
      where: { id },
      data: { verificationStatus },
    });
    return this.findById(id);
  },

  async updateFacilities(id, facilities) {
    if (Array.isArray(facilities) && facilities.length > 0) {
      const operations = facilities.map((fac) =>
        prisma.hospitalFacility.upsert({
          where: {
            hospitalId_facilityType: {
              hospitalId: id,
              facilityType: fac.type || fac.facilityType,
            },
          },
          create: {
            hospitalId: id,
            facilityType: fac.type || fac.facilityType,
            isOperational: fac.isOperational ?? true,
            totalUnits: fac.totalUnits ?? 1,
            availableUnits: fac.availableUnits ?? 1,
          },
          update: {
            isOperational: fac.isOperational ?? true,
            availableUnits: fac.availableUnits ?? 1,
          },
        })
      );
      await prisma.$transaction(operations);
    }
    return this.findById(id);
  },

  async create(data) {
    const slug = data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now();
    const created = await prisma.hospital.create({
      data: {
        id: data.id || undefined,
        name: data.name,
        slug,
        verificationStatus: data.verification_status || data.verificationStatus || 'PENDING',
        demoEligibility: data.demo_eligibility !== undefined ? data.demo_eligibility : (data.demoEligibility || false),
        isSyntheticData: data.is_synthetic_data !== undefined ? data.is_synthetic_data : (data.isSyntheticData || false),
        hasEmergencyDepartment: data.hasEmergencyDepartment !== undefined ? data.hasEmergencyDepartment : true,
        emergencyStatus: data.ed_status || data.emergencyStatus || 'OPEN',
        phone: data.phone || '000-000-0000',
        emergencyHotline: data.emergencyHotline || null,
        email: data.email || null,
        website: data.website || null,
        address: data.address || '',
        city: data.city || '',
        state: data.state || '',
        pincode: data.pincode || '',
        latitude: data.latitude ?? data.lat ?? null,
        longitude: data.longitude ?? data.lon ?? null,
        rating: data.rating || 4.0,
        totalBeds: data.total_beds || data.totalBeds || 0,
        bedAvailability: data.beds ? {
          create: {
            totalGeneral: data.beds.general?.total || 0,
            availableGeneral: data.beds.general?.available || 0,
            totalIcu: data.beds.icu?.total || 0,
            availableIcu: data.beds.icu?.available || 0,
            totalVentilators: data.beds.ventilators?.total || 0,
            availableVentilators: data.beds.ventilators?.available || 0,
          },
        } : undefined,
      },
      include: {
        bedAvailability: true,
        facilities: true,
        departments: true,
      },
    });

    return this._formatHospital(created);
  },

  /**
   * PostGIS Spheroidal Spatial Query: Find eligible hospitals within radiusKm.
   * Returns distance in kilometers via ST_Distance(geography).
   */
  async findNearby(lon, lat, radiusKm = 50, isDemoMode = false) {
    if (lat === null || lat === undefined || lon === null || lon === undefined) {
      // Spatial queries strictly skipped when caller coordinates are NULL
      return [];
    }

    const radiusMeters = radiusKm * 1000;

    // Raw PostGIS query using ST_DWithin and ST_Distance on location_point geography
    const results = await prisma.$queryRaw`
      SELECT 
        h.id, h.name, h.slug, h.verification_status, h.demo_eligibility, h.is_synthetic_data,
        h.has_emergency_department, h.emergency_status, h.phone, h.address, h.city,
        h.latitude, h.longitude, h.rating,
        ST_Distance(h.location_point, ST_SetSRID(ST_MakePoint(${lon}, ${lat}), 4326)::geography) / 1000.0 AS distance_km
      FROM hospitals h
      WHERE h.location_point IS NOT NULL
        AND ST_DWithin(h.location_point, ST_SetSRID(ST_MakePoint(${lon}, ${lat}), 4326)::geography, ${radiusMeters})
        AND (
          (h.verification_status = 'VERIFIED' AND h.is_synthetic_data = FALSE)
          OR 
          (${isDemoMode} = TRUE AND h.demo_eligibility = TRUE AND h.is_synthetic_data = TRUE AND h.verification_status != 'VERIFIED')
        )
      ORDER BY distance_km ASC
    `;

    return results;
  },

  _formatHospital(h) {
    return {
      id: h.id,
      name: h.name,
      slug: h.slug,
      verification_status: h.verificationStatus,
      demo_eligibility: h.demoEligibility,
      is_synthetic_data: h.isSyntheticData,
      ed_status: h.emergencyStatus,
      hasEmergencyDepartment: h.hasEmergencyDepartment,
      phone: h.phone,
      emergencyHotline: h.emergencyHotline,
      email: h.email,
      website: h.website,
      address: h.address,
      city: h.city,
      state: h.state,
      pincode: h.pincode,
      lat: h.latitude,
      lon: h.longitude,
      latitude: h.latitude,
      longitude: h.longitude,
      rating: h.rating,
      total_beds: h.totalBeds,
      beds: h.bedAvailability ? {
        general: { total: h.bedAvailability.totalGeneral, available: h.bedAvailability.availableGeneral },
        icu: { total: h.bedAvailability.totalIcu, available: h.bedAvailability.availableIcu },
        nicu: { total: h.bedAvailability.totalNicu, available: h.bedAvailability.availableNicu },
        picu: { total: h.bedAvailability.totalPicu, available: h.bedAvailability.availablePicu },
        ventilators: { total: h.bedAvailability.totalVentilators, available: h.bedAvailability.availableVentilators },
      } : {
        general: { total: 0, available: 0 },
        icu: { total: 0, available: 0 },
        ventilators: { total: 0, available: 0 },
      },
      facilities: (h.facilities || []).map((f) => ({
        type: f.facilityType,
        facilityType: f.facilityType,
        isOperational: f.isOperational,
        totalUnits: f.totalUnits,
        availableUnits: f.availableUnits,
      })),
      departments: (h.departments || []).map((d) => ({
        name: d.departmentName,
        headOfDepartment: d.headOfDepartment,
        isOperational: d.isOperational,
      })),
      last_resource_update: h.bedAvailability?.lastUpdated?.toISOString() || h.updatedAt?.toISOString(),
      provenance: {
        isSyntheticData: h.isSyntheticData,
        demoEligibility: h.demoEligibility,
        verificationStatus: h.verificationStatus,
        provenanceBadge: h.isSyntheticData ? 'SYNTHETIC_PROTOTYPE_DATA' : 'OFFICIALLY_VERIFIED_INSTITUTION',
        disclaimer: h.isSyntheticData 
          ? 'CRITICAL WARNING: SYNTHETIC DEMO DATA. This hospital record contains simulated prototype data for academic evaluation. Bed counts, doctor shifts, facilities, and telemetry are synthetic and NOT verified live medical resources.'
          : null,
      },
    };
  },
};

module.exports = postgresHospitalRepository;
