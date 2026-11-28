/**
 * LifeLink - Geodesic Navigation Utilities (Haversine Formula)
 * Computes great-circle distance and estimates driving travel times as a fallback for OSRM.
 */

/**
 * Calculate distance in kilometers between two lat/lon points using the Haversine formula
 */
const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) {
    return 999.0;
  }
  const R = 6371; // Earth radius in kilometers
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((R * c).toFixed(1));
};

/**
 * Estimate driving travel time in minutes based on distance
 * Uses an urban road tortuosity factor of 1.41 at 30 km/h average speed
 */
const estimateTravelTimeMinutes = (distanceKm) => {
  const roadDistanceKm = distanceKm * 1.41;
  const timeMinutes = Math.ceil((roadDistanceKm / 30) * 60);
  return Math.max(3, timeMinutes); // Minimum 3 minutes
};

module.exports = {
  calculateDistanceKm,
  estimateTravelTimeMinutes,
};
