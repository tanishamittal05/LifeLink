/**
 * LifeLink - Ambulance Fleet & Simulated Telemetry Service (Module 6)
 *
 * NOTE: As strictly mandated by Phase 3 architecture, ambulance movement uses
 * SIMULATED_DEMO_TRACKING for demonstration. LIVE_GPS is preserved as an
 * interface specification for future hardware integration.
 */

const ambulanceRepository = require('../repositories/ambulanceRepository');
const emergencyRepository = require('../repositories/emergencyRepository');
const auditLogRepository = require('../repositories/auditLogRepository');
const { getRoute, generateInterpolatedWaypoints } = require('../config/osrm');
const { emitSocketEvent, broadcastEmergencyStatusUpdated } = require('../socket/socketManager');
const { verifyGuestEmergencyToken } = require('../utils/tokenUtils');

const formatPublicAmbulance = (a, index = 0) => ({
  id: a.id,
  publicLabel: `Ambulance Unit ${index + 1} (${a.ambulanceType || a.type})`,
  ambulanceType: a.ambulanceType || a.type,
  hospitalName: a.hospitalName || 'Affiliated Hospital',
  currentStatus: a.currentStatus || a.status,
  isAvailable: (a.currentStatus || a.status) === 'AVAILABLE',
  trackingSource: 'SIMULATED_DEMO_TRACKING',
  is_synthetic_data: true,
  routeWaypoints: a.routeWaypoints || [],
});

class AmbulanceService {
  async getAll(filters = {}, user = null) {
    const ambulances = await ambulanceRepository.getAll(filters);

    if (user?.role === 'SUPER_ADMIN') {
      return ambulances;
    }

    if (user?.role === 'HOSPITAL_ADMIN') {
      return ambulances.map((a, i) =>
        a.hospitalId === user.hospitalId ? a : formatPublicAmbulance(a, i)
      );
    }

    if (user?.role === 'AMBULANCE_OPERATOR') {
      return ambulances.map((a, i) =>
        a.id === user.ambulanceId ? a : formatPublicAmbulance(a, i)
      );
    }

    if (user?.role === 'USER') {
      const userEmergencies = await emergencyRepository.getAll({ userId: user.id });
      const assignedAmbulanceIds = new Set(
        userEmergencies.map((e) => e.ambulance?.id).filter(Boolean)
      );
      return ambulances.map((a, i) =>
        assignedAmbulanceIds.has(a.id) ? a : formatPublicAmbulance(a, i)
      );
    }

    // Public / Unauthenticated / Unaffiliated callers receive masked allowlist
    return ambulances.map((a, i) => formatPublicAmbulance(a, i));
  }

  async getById(id, user = null, guestToken = null) {
    const amb = await ambulanceRepository.findById(id);
    if (!amb) {
      throw { statusCode: 404, message: `Ambulance with ID '${id}' not found.` };
    }

    if (user?.role === 'SUPER_ADMIN') {
      return amb;
    }

    if (user?.role === 'HOSPITAL_ADMIN' && amb.hospitalId === user.hospitalId) {
      return amb;
    }

    if (user?.role === 'AMBULANCE_OPERATOR' && amb.id === user.ambulanceId) {
      return amb;
    }

    if (user?.role === 'USER') {
      const userEmergencies = await emergencyRepository.getAll({ userId: user.id });
      const isAssigned = userEmergencies.some((e) => e.ambulance?.id === id);
      if (isAssigned) return amb;
    }

    if (guestToken) {
      try {
        const decoded = verifyGuestEmergencyToken(guestToken);
        const emergency = await emergencyRepository.findById(decoded.emergencyId);
        if (emergency && emergency.ambulance?.id === id) {
          return amb;
        }
      } catch (err) {}
    }

    return formatPublicAmbulance(amb, 0);
  }

  /**
   * Update Ambulance Status (e.g., ACCEPTED, ON_THE_WAY, ARRIVED, PATIENT_PICKED_UP, etc.)
   */
  async updateStatus(id, newStatus, extraData = {}, user, ipAddress = '127.0.0.1') {
    const amb = await ambulanceRepository.findById(id);
    if (!amb) {
      throw { statusCode: 404, message: `Ambulance with ID '${id}' not found.` };
    }

    // RBAC: Assigned operator, Hospital Admin of that hospital, or Super Admin
    const isOperator = user.role === 'AMBULANCE_OPERATOR' && user.ambulanceId === id;
    const isHospitalAdmin = user.role === 'HOSPITAL_ADMIN' && user.hospitalId === amb.hospitalId;
    const isSuperAdmin = user.role === 'SUPER_ADMIN';

    if (!isOperator && !isHospitalAdmin && !isSuperAdmin) {
      throw {
        statusCode: 403,
        message: 'Forbidden: You do not have permission to update this ambulance.',
      };
    }

    const updated = await ambulanceRepository.updateStatus(id, newStatus, extraData);

    // Broadcast telemetry update to rooms
    emitSocketEvent(`ambulance_${id}`, 'ambulance_status_updated', updated);

    if (updated.assignedEmergencyId) {
      let ticketNumber = updated.assignedEmergencyId;
      const emergency = (await emergencyRepository.findById(updated.assignedEmergencyId)) ||
        (await emergencyRepository.findByTicketNumber(updated.assignedEmergencyId));
      if (emergency?.ticketNumber) ticketNumber = emergency.ticketNumber;

      emitSocketEvent(`emergency_${ticketNumber}`, 'ambulance_telemetry_updated', {
        ambulanceId: id,
        status: newStatus,
        location: updated.currentLocation,
        speedKmh: updated.speedKmh,
        etaMinutes: updated.estimatedMinutes,
        trackingMode: 'SIMULATED_DEMO_TRACKING',
      });
    }

    await auditLogRepository.create({
      userId: user.id,
      userName: user.fullName,
      role: user.role,
      action: 'UPDATE_AMBULANCE_STATUS',
      resourceType: 'AMBULANCE',
      resourceId: id,
      details: `Ambulance status changed to ${newStatus} by ${user.fullName}`,
      ipAddress,
    });

    return updated;
  }

  /**
   * Dispatch ambulance to an emergency with atomic claim and simulated demonstration route
   */
  async dispatchAmbulance(id, emergencyId, user, ipAddress = '127.0.0.1') {
    const amb = await ambulanceRepository.findById(id);
    if (!amb) {
      throw { statusCode: 404, message: `Ambulance with ID '${id}' not found.` };
    }

    const emergency = await emergencyRepository.findById(emergencyId);
    if (!emergency) {
      throw { statusCode: 404, message: `Emergency with ID '${emergencyId}' not found.` };
    }

    // 1. Emergency state check
    if (emergency.status === 'COMPLETED' || emergency.status === 'CANCELLED') {
      throw {
        statusCode: 400,
        message: `Cannot dispatch ambulance for an emergency with status '${emergency.status}'.`,
      };
    }

    // 2. Caller authorization & affiliation alignment
    if (user) {
      if (user.role === 'HOSPITAL_ADMIN') {
        if (amb.hospitalId !== user.hospitalId) {
          throw {
            statusCode: 403,
            message: 'Forbidden: You can only dispatch ambulances from your own hospital fleet.',
          };
        }
      } else if (user.role === 'AMBULANCE_OPERATOR') {
        if (user.ambulanceId !== id) {
          throw {
            statusCode: 403,
            message: 'Forbidden: You can only dispatch your own assigned ambulance.',
          };
        }
      }
    }

    // 3. Synchronous atomic compare-and-claim before any await
    const claimResult = await ambulanceRepository.claimForDispatch(id, emergencyId);
    if (!claimResult.success) {
      throw {
        statusCode: 409,
        message: 'Ambulance is unavailable or already assigned to another incident.',
      };
    }

    let route = {
      source: 'COORDINATES_UNAVAILABLE',
      distanceKm: 0,
      travelTimeMinutes: 0,
      waypoints: [],
    };

    try {
      if (
        emergency.location &&
        typeof emergency.location.lat === 'number' &&
        typeof emergency.location.lon === 'number' &&
        amb.currentLocation &&
        typeof amb.currentLocation.lat === 'number' &&
        typeof amb.currentLocation.lon === 'number'
      ) {
        route = await getRoute(
          amb.currentLocation.lat,
          amb.currentLocation.lon,
          emergency.location.lat,
          emergency.location.lon
        );
      }

      const updated = await ambulanceRepository.updateStatus(id, 'ON_THE_WAY', {
        assignedEmergencyId: emergencyId,
        pickupLocation: emergency.location,
        destinationHospital: emergency.hospital,
        estimatedMinutes: route.travelTimeMinutes,
        speedKmh: 45,
        routeWaypoints: route.waypoints,
        trackingSource: 'SIMULATED_DEMO_TRACKING',
      });

      // Update emergency incident record with assigned ambulance
      const updatedEmergency = await emergencyRepository.update(emergencyId, {
        ambulance: {
          id: updated.id,
          vehicleNumber: updated.vehicleNumber,
          type: updated.ambulanceType,
          driverName: updated.driverName,
          driverPhone: updated.driverPhone,
          etaMinutes: route.travelTimeMinutes,
          trackingMode: 'SIMULATED_DEMO_TRACKING',
        },
        status: 'ON_THE_WAY',
      });

      // Role-isolated socket broadcast
      broadcastEmergencyStatusUpdated(updatedEmergency);

      emitSocketEvent(`ambulance_${id}`, 'mission_dispatched', {
        emergencyId,
        pickupLocation: emergency.location,
        waypoints: route.waypoints,
      });

      await auditLogRepository.create({
        userId: user ? user.id : 'SYSTEM',
        userName: user ? user.fullName : 'Operator',
        role: user ? user.role : 'SYSTEM',
        action: 'AMBULANCE_DISPATCH_RECORDED',
        resourceType: 'AMBULANCE',
        resourceId: id,
        details: `Ambulance ${updated.vehicleNumber} dispatched to emergency ticket ${emergency.ticketNumber}`,
        ipAddress,
      });

      return updated;
    } catch (err) {
      // Conditional rollback if routing or emergency update failed
      await ambulanceRepository.rollbackDispatch(id, emergencyId);
      throw err;
    }
  }

  /**
   * Simulate a movement step along precomputed waypoints for demo playback
   */
  async simulateStep(id, user = null, ipAddress = '127.0.0.1') {
    const amb = await ambulanceRepository.findById(id);
    if (!amb) {
      throw { statusCode: 404, message: `Ambulance with ID '${id}' not found.` };
    }

    const waypoints = amb.routeWaypoints || [];
    if (waypoints.length <= 1) {
      // Reached destination or no route
      const arrivedAmbulance = await ambulanceRepository.updateStatus(id, 'ARRIVED', {
        estimatedMinutes: 0,
        speedKmh: 0,
      });

      if (amb.assignedEmergencyId) {
        let ticketNumber = amb.assignedEmergencyId;
        const emergency = (await emergencyRepository.findById(amb.assignedEmergencyId)) ||
          (await emergencyRepository.findByTicketNumber(amb.assignedEmergencyId));
        if (emergency?.ticketNumber) ticketNumber = emergency.ticketNumber;

        emitSocketEvent(`emergency_${ticketNumber}`, 'ambulance_arrived', {
          ambulanceId: id,
          location: amb.currentLocation,
        });
      }
      return arrivedAmbulance;
    }

    // Shift to next waypoint
    const nextWaypoint = waypoints[1];
    const remainingWaypoints = waypoints.slice(1);
    const newEta = Math.max(1, Math.round((remainingWaypoints.length / waypoints.length) * amb.estimatedMinutes));

    const updated = await ambulanceRepository.updateStatus(id, amb.currentStatus, {
      currentLocation: nextWaypoint,
      routeWaypoints: remainingWaypoints,
      estimatedMinutes: newEta,
      speedKmh: 48,
    });

    if (updated.assignedEmergencyId) {
      let ticketNumber = updated.assignedEmergencyId;
      const emergency = (await emergencyRepository.findById(updated.assignedEmergencyId)) ||
        (await emergencyRepository.findByTicketNumber(updated.assignedEmergencyId));
      if (emergency?.ticketNumber) ticketNumber = emergency.ticketNumber;

      emitSocketEvent(`emergency_${ticketNumber}`, 'ambulance_location_updated', {
        ambulanceId: id,
        currentLocation: nextWaypoint,
        etaMinutes: newEta,
        speedKmh: 48,
        trackingMode: 'SIMULATED_DEMO_TRACKING',
      });
    }

    return updated;
  }
}

const ambulanceService = new AmbulanceService();
module.exports = ambulanceService;
