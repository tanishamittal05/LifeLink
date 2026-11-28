/**
 * LifeLink - OSRM Routing Service with Automatic Haversine Fallback
 * Provides road distance, estimated travel time, and route geometry.
 *
 * NOTE: If OSRM is unreachable or times out, the service seamlessly
 * falls back to geodesic Haversine distance with urban tortuosity adjustment.
 */

const config = require('./env');
const { calculateDistanceKm, estimateTravelTimeMinutes } = require('../utils/haversine');

/**
 * Generate interpolated waypoints between two coordinates for simulated demo playback
 */
const generateInterpolatedWaypoints = (lat1, lon1, lat2, lon2, steps = 6) => {
  const waypoints = [];
  for (let i = 0; i <= steps; i++) {
    const fraction = i / steps;
    waypoints.push({
      lat: parseFloat((lat1 + (lat2 - lat1) * fraction).toFixed(5)),
      lon: parseFloat((lon1 + (lon2 - lon1) * fraction).toFixed(5)),
    });
  }
  return waypoints;
};

/**
 * Calculate driving route between origin and destination
 * @param {number} lat1
 * @param {number} lon1
 * @param {number} lat2
 * @param {number} lon2
 * @returns {Promise<{
 *   source: string,
 *   distanceKm: number,
 *   travelTimeMinutes: number,
 *   waypoints: Array<{ lat: number, lon: number }>
 * }>}
 */
const getRoute = async (lat1, lon1, lat2, lon2) => {
  // If coordinates are invalid, use fallback immediately
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) {
    const dist = calculateDistanceKm(lat1, lon1, lat2, lon2);
    return {
      source: 'HAVERSINE_FALLBACK',
      distanceKm: dist,
      travelTimeMinutes: estimateTravelTimeMinutes(dist),
      waypoints: [],
    };
  }

  const osrmUrl = `${config.osrmBaseUrl}/route/v1/driving/${lon1},${lat1};${lon2},${lat2}?overview=full&geometries=geojson`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000); // 2 second timeout

    const response = await fetch(osrmUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'LifeLink-Emergency-Platform/1.0' },
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        const distanceKm = parseFloat((route.distance / 1000).toFixed(1));
        const travelTimeMinutes = Math.max(3, Math.ceil(route.duration / 60));
        const waypoints = route.geometry.coordinates.map(([lon, lat]) => ({ lat, lon }));

        return {
          source: 'OSRM',
          distanceKm,
          travelTimeMinutes,
          waypoints,
        };
      }
    }
  } catch (err) {
    // Graceful fallback on network timeout, OSRM outage, or unreachability
  }

  // Fallback to Haversine
  const distanceKm = calculateDistanceKm(lat1, lon1, lat2, lon2);
  const travelTimeMinutes = estimateTravelTimeMinutes(distanceKm);
  const waypoints = generateInterpolatedWaypoints(lat1, lon1, lat2, lon2);

  return {
    source: 'HAVERSINE_FALLBACK',
    distanceKm,
    travelTimeMinutes,
    waypoints,
  };
};

module.exports = {
  getRoute,
  generateInterpolatedWaypoints,
};
