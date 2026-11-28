/**
 * LifeLink - PostgreSQL Doctor Repository
 * Implements doctor catalog, specialties, and shift rosters using Prisma ORM.
 */

const { prisma } = require('./prismaClient');

const postgresDoctorRepository = {
  async findById(id) {
    if (!id) return null;
    const doc = await prisma.doctor.findUnique({
      where: { id },
      include: {
        hospital: true,
        specializations: true,
        availabilities: {
          orderBy: { shiftStart: 'desc' },
          take: 5,
        },
      },
    });
    return doc ? this._formatDoctor(doc) : null;
  },

  async findByHospital(hospitalId) {
    const list = await prisma.doctor.findMany({
      where: { hospitalId },
      include: {
        specializations: true,
        availabilities: {
          orderBy: { shiftStart: 'desc' },
          take: 1,
        },
      },
    });
    return list.map((d) => this._formatDoctor(d));
  },

  async getAll() {
    const list = await prisma.doctor.findMany({
      include: {
        hospital: true,
        specializations: true,
        availabilities: {
          orderBy: { shiftStart: 'desc' },
          take: 1,
        },
      },
    });
    return list.map((d) => this._formatDoctor(d));
  },

  async updateDutyStatus(id, dutyStatus) {
    const isOnDuty = dutyStatus === 'ON_DUTY' || dutyStatus === 'AVAILABLE';
    const now = new Date();

    // Upsert a shift availability record for today
    await prisma.doctorAvailability.create({
      data: {
        doctorId: id,
        shiftStart: now,
        shiftEnd: new Date(now.getTime() + 8 * 60 * 60 * 1000), // 8 hour shift
        isOnDuty,
        status: dutyStatus,
      },
    });

    return this.findById(id);
  },

  async assignEmergency(id, emergencyId) {
    return this.findById(id);
  },

  async create(data) {
    const licenseNumber = data.licenseNumber || `LIC-${Math.floor(100000 + Math.random() * 900000)}`;
    const created = await prisma.doctor.create({
      data: {
        id: data.id || undefined,
        hospitalId: data.hospitalId,
        userId: data.userId || null,
        fullName: data.fullName || data.name,
        licenseNumber,
        qualification: data.qualification || 'MBBS, MD',
        experienceYears: data.experienceYears || 5,
        phone: data.phone || null,
        email: data.email || null,
        isActive: data.isActive !== undefined ? data.isActive : true,
        specializations: data.specialty ? {
          create: {
            specialtyName: data.specialty,
            isPrimary: true,
          },
        } : undefined,
      },
      include: {
        hospital: true,
        specializations: true,
      },
    });

    return this._formatDoctor(created);
  },

  _formatDoctor(d) {
    const primarySpecialty = d.specializations?.find((s) => s.isPrimary)?.specialtyName || d.specializations?.[0]?.specialtyName || 'General Emergency';
    const latestShift = d.availabilities?.[0];
    return {
      id: d.id,
      name: d.fullName,
      fullName: d.fullName,
      hospitalId: d.hospitalId,
      hospitalName: d.hospital?.name || null,
      specialty: primarySpecialty,
      specialties: (d.specializations || []).map((s) => s.specialtyName),
      dutyStatus: latestShift?.status || (latestShift?.isOnDuty ? 'AVAILABLE' : 'OFF_DUTY'),
      shift: latestShift ? {
        start: latestShift.shiftStart.toISOString(),
        end: latestShift.shiftEnd.toISOString(),
        isOnDuty: latestShift.isOnDuty,
      } : null,
      licenseNumber: d.licenseNumber,
      qualification: d.qualification,
      experienceYears: d.experienceYears,
      is_synthetic_data: true,
    };
  },
};

module.exports = postgresDoctorRepository;
