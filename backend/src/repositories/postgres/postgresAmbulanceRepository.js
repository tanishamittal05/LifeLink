/**
 * LifeLink - PostgreSQL Ambulance Repository
 * Implements fleet management and telemetry persistence using Prisma ORM.
 */

const { prisma } = require('./prismaClient');

const postgresAmbulanceRepository = {
  async findById(id) {
    if (!id) return null;
    const amb = await prisma.ambulance.findUnique({
      where: { id },
      include: {
        hospital: true,
        operatorUser: true,
      },
    });
    return amb ? this._formatAmbulance(amb) : null;
  },

  async getAll(filters = {}) {
    const where = {};
    if (filters.status) where.status = filters.status;
    if (filters.hospitalId) where.hospitalId = filters.hospitalId;
    if (filters.ambulanceType) where.type = filters.ambulanceType;

    const list = await prisma.ambulance.findMany({
      where,
      include: { hospital: true },
      orderBy: { createdAt: 'desc' },
    });

    return list.map((a) => this._formatAmbulance(a));
  },

  async updateStatus(id, status, extraData = {}) {
    const updated = await prisma.ambulance.update({
      where: { id },
      data: {
        status,
        lastTelemetry: new Date(),
      },
      include: { hospital: true },
    });

    return this._formatAmbulance(updated);
  },

  async updateLocation(id, location, headingDeg = null, speedKmh = null) {
    const lat = location.lat !== undefined ? location.lat : location.latitude;
    const lon = location.lon !== undefined ? location.lon : location.longitude;

    if (lat !== null && lon !== null && lat !== undefined && lon !== undefined) {
      const [updated] = await prisma.$transaction([
        prisma.ambulance.update({
          where: { id },
          data: {
            latitude: lat,
            longitude: lon,
            heading: headingDeg !== null ? headingDeg : undefined,
            speed: speedKmh !== null ? speedKmh : undefined,
            lastTelemetry: new Date(),
          },
          include: { hospital: true },
        }),
        prisma.ambulanceLocationHistory.create({
          data: {
            ambulanceId: id,
            latitude: lat,
            longitude: lon,
            heading: headingDeg,
            speed: speedKmh,
          },
        }),
      ]);
      return this._formatAmbulance(updated);
    }

    const updated = await prisma.ambulance.update({
      where: { id },
      data: {
        latitude: lat,
        longitude: lon,
        heading: headingDeg !== null ? headingDeg : undefined,
        speed: speedKmh !== null ? speedKmh : undefined,
        lastTelemetry: new Date(),
      },
      include: { hospital: true },
    });

    return this._formatAmbulance(updated);
  },

  async findAvailable(ambulanceType = null, hospitalId = null) {
    const where = { status: 'AVAILABLE', isActive: true };
    if (ambulanceType) where.type = ambulanceType;
    if (hospitalId) where.hospitalId = hospitalId;

    const list = await prisma.ambulance.findMany({
      where,
      include: { hospital: true },
    });

    return list.map((a) => this._formatAmbulance(a));
  },

  async create(data) {
    const vehicleNumber = data.vehicleNumber || data.vehicle_number || `AMB-${Math.floor(1000 + Math.random() * 9000)}`;
    const lat = data.currentLocation?.lat ?? data.latitude ?? null;
    const lon = data.currentLocation?.lon ?? data.longitude ?? null;

    const created = await prisma.ambulance.create({
      data: {
        id: data.id || undefined,
        vehicleNumber,
        hospitalId: data.hospitalId,
        operatorUserId: data.operatorUserId || null,
        type: data.ambulanceType || data.type || 'BASIC',
        status: data.currentStatus || data.status || 'AVAILABLE',
        latitude: lat,
        longitude: lon,
        heading: data.headingDeg || data.heading || null,
        speed: data.speedKmh || data.speed || null,
        isActive: data.isActive !== undefined ? data.isActive : true,
      },
      include: { hospital: true },
    });

    return this._formatAmbulance(created);
  },

  async claimForDispatch(ambulanceId, emergencyId) {
    const amb = await this.findById(ambulanceId);
    if (!amb) return { success: false, reason: 'NOT_FOUND' };
    if (amb.currentStatus !== 'AVAILABLE') return { success: false, reason: 'UNAVAILABLE' };
    const updated = await this.updateStatus(ambulanceId, 'ASSIGNED', { assignedEmergencyId: emergencyId });
    return { success: true, ambulance: updated };
  },

  async rollbackDispatch(ambulanceId, emergencyId) {
    const amb = await this.findById(ambulanceId);
    if (amb && amb.currentStatus === 'ASSIGNED') {
      const updated = await this.updateStatus(ambulanceId, 'AVAILABLE', { assignedEmergencyId: null });
      return { success: true, ambulance: updated };
    }
    return { success: false, reason: 'NOOP' };
  },

  _formatAmbulance(a) {
    return {
      id: a.id,
      vehicleNumber: a.vehicleNumber,
      hospitalId: a.hospitalId,
      hospitalName: a.hospital?.name || null,
      operatorUserId: a.operatorUserId,
      ambulanceType: a.type,
      currentStatus: a.status,
      currentLocation: {
        lat: a.latitude,
        lon: a.longitude,
      },
      headingDeg: a.heading,
      speedKmh: a.speed,
      trackingSource: 'SIMULATED_DEMO_TRACKING',
      is_synthetic_data: true,
      createdAt: a.createdAt?.toISOString(),
      updatedAt: a.lastTelemetry?.toISOString(),
    };
  },
};

module.exports = postgresAmbulanceRepository;
