/**
 * LifeLink - PostgreSQL Emergency Incident Repository
 * Implements emergency lifecycle persistence using Prisma ORM.
 */

const { prisma } = require('./prismaClient');

const postgresEmergencyRepository = {
  async findById(id) {
    if (!id) return null;
    const item = await prisma.emergencyRequest.findUnique({
      where: { id },
      include: {
        category: true,
        selectedHospital: true,
        guestAccessToken: true,
        ambulanceAssignments: {
          include: { ambulance: true, assignedDoctor: true },
        },
        aiTriageRecords: true,
      },
    });
    return item ? this._formatEmergency(item) : null;
  },

  async findByTicketNumber(ticketNumber) {
    if (!ticketNumber) return null;
    const item = await prisma.emergencyRequest.findUnique({
      where: { ticketNumber },
      include: {
        category: true,
        selectedHospital: true,
        guestAccessToken: true,
        ambulanceAssignments: {
          include: { ambulance: true, assignedDoctor: true },
        },
        aiTriageRecords: true,
      },
    });
    return item ? this._formatEmergency(item) : null;
  },

  async create(data) {
    const rand = Math.floor(1000 + Math.random() * 9000);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const ticketNumber = data.ticketNumber || `EMG-${dateStr}-${rand}`;

    const loc = data.location || {};
    const lat = loc.lat !== undefined ? loc.lat : data.latitude;
    const lon = loc.lon !== undefined ? loc.lon : data.longitude;
    const locationType = loc.acquisitionMode || data.locationType || 'UNKNOWN';

    // Resolve categoryId if needed
    let categoryId = data.categoryId;
    if (categoryId === 'other' || !categoryId) {
      const defaultCat = await prisma.emergencyCategory.findFirst();
      categoryId = defaultCat ? defaultCat.id : null;
    }

    const created = await prisma.emergencyRequest.create({
      data: {
        id: data.id || undefined,
        ticketNumber,
        userId: data.userId || null,
        categoryId: categoryId,
        status: data.status || 'PENDING',
        priority: data.priority || 'MEDIUM',
        patientName: data.patientName || data.callerName || 'Anonymous / Bystander',
        patientPhone: data.patientPhone || data.callerPhone || null,
        description: data.description || data.notes || '',
        locationType: locationType,
        latitude: lat !== undefined ? lat : null,
        longitude: lon !== undefined ? lon : null,
        locationAddress: loc.address || data.locationAddress || 'Location unknown',
        landmark: loc.landmark || data.landmark || null,
        selectedHospitalId: data.selectedHospitalId || data.hospital?.id || null,
      },
      include: {
        category: true,
        selectedHospital: true,
      },
    });

    return this._formatEmergency(created);
  },

  async update(id, updates) {
    const data = {};
    if (updates.status) data.status = updates.status;
    if (updates.priority) data.priority = updates.priority;
    if (updates.notes !== undefined) data.description = updates.notes;
    if (updates.description !== undefined) data.description = updates.description;
    if (updates.selectedHospitalId !== undefined) data.selectedHospitalId = updates.selectedHospitalId;
    if (updates.hospital?.id) data.selectedHospitalId = updates.hospital.id;

    if (updates.location) {
      if (updates.location.lat !== undefined) data.latitude = updates.location.lat;
      if (updates.location.lon !== undefined) data.longitude = updates.location.lon;
      if (updates.location.acquisitionMode) data.locationType = updates.location.acquisitionMode;
      if (updates.location.address) data.locationAddress = updates.location.address;
      if (updates.location.landmark) data.landmark = updates.location.landmark;
    }

    const updated = await prisma.emergencyRequest.update({
      where: { id },
      data,
      include: {
        category: true,
        selectedHospital: true,
      },
    });

    return this._formatEmergency(updated);
  },

  async updateStatus(id, newStatus, extraData = {}) {
    return this.update(id, { status: newStatus, ...extraData });
  },

  async getAll(filters = {}) {
    const where = {};
    if (filters.status) where.status = filters.status;
    if (filters.hospitalId) where.selectedHospitalId = filters.hospitalId;
    if (filters.userId) where.userId = filters.userId;

    const list = await prisma.emergencyRequest.findMany({
      where,
      include: {
        category: true,
        selectedHospital: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return list.map((item) => this._formatEmergency(item));
  },

  _formatEmergency(e) {
    const hasCoords = e.latitude !== null && e.longitude !== null;
    return {
      id: e.id,
      ticketNumber: e.ticketNumber,
      userId: e.userId,
      callerName: e.patientName,
      callerPhone: e.patientPhone,
      patientName: e.patientName,
      patientPhone: e.patientPhone,
      categoryId: e.categoryId,
      categoryName: e.category?.name || 'Emergency',
      description: e.description,
      notes: e.description,
      status: e.status,
      priority: e.priority,
      location: {
        address: e.locationAddress || 'Location unknown',
        lat: e.latitude,
        lon: e.longitude,
        latitude: e.latitude,
        longitude: e.longitude,
        acquisitionMode: e.locationType,
        hasCoordinates: hasCoords,
        isLocationConfirmed: hasCoords && e.locationType !== 'UNKNOWN',
        landmark: e.landmark || null,
      },
      hospital: e.selectedHospital ? {
        id: e.selectedHospital.id,
        name: e.selectedHospital.name,
      } : null,
      is_prototype_request: true,
      createdAt: e.createdAt?.toISOString(),
      updatedAt: e.updatedAt?.toISOString(),
    };
  },
};

module.exports = postgresEmergencyRepository;
