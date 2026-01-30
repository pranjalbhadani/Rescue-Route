/**
 * =============================================================================
 * GEO UTILITIES - Haversine Distance & Coordinate Functions
 * =============================================================================
 * 
 * PURPOSE:
 * This module provides geographical utility functions essential for graph-based
 * routing. The primary function is calculating distances between GPS coordinates.
 * 
 * WHY HAVERSINE?
 * - Earth is approximately spherical, so straight-line (Euclidean) distance won't work
 * - Haversine formula calculates the great-circle distance between two points
 * - Accounts for Earth's curvature, giving accurate distance in meters
 * - Essential for:
 *   1. Computing edge weights in the road graph
 *   2. Finding nearest nodes to user locations
 *   3. A* heuristic (admissible because straight-line ≤ road distance)
 * 
 * TIME COMPLEXITY: O(1) - constant time calculation
 * SPACE COMPLEXITY: O(1) - no additional data structures
 */

// Earth's radius in meters (mean radius)
const EARTH_RADIUS_METERS = 6371000;

/**
 * Converts degrees to radians
 * @param {number} degrees - Angle in degrees
 * @returns {number} - Angle in radians
 */
function toRadians(degrees) {
    return degrees * (Math.PI / 180);
}

/**
 * Haversine Distance Formula
 * 
 * FORMULA EXPLANATION:
 * The Haversine formula determines the great-circle distance between two points
 * on a sphere given their longitudes and latitudes.
 * 
 * Mathematical formula:
 * a = sin²(Δlat/2) + cos(lat1) * cos(lat2) * sin²(Δlon/2)
 * c = 2 * atan2(√a, √(1−a))
 * d = R * c
 * 
 * where:
 * - R = Earth's radius
 * - lat1, lat2 = latitudes of point 1 and 2 (in radians)
 * - Δlat = lat2 - lat1
 * - Δlon = lon2 - lon1
 * 
 * @param {number} lat1 - Latitude of point 1 (degrees)
 * @param {number} lon1 - Longitude of point 1 (degrees)
 * @param {number} lat2 - Latitude of point 2 (degrees)
 * @param {number} lon2 - Longitude of point 2 (degrees)
 * @returns {number} - Distance in meters
 * 
 * TIME COMPLEXITY: O(1)
 * SPACE COMPLEXITY: O(1)
 */
function haversineDistance(lat1, lon1, lat2, lon2) {
    // Convert all coordinates to radians
    const phi1 = toRadians(lat1);
    const phi2 = toRadians(lat2);
    const deltaPhi = toRadians(lat2 - lat1);
    const deltaLambda = toRadians(lon2 - lon1);

    // Haversine formula components
    const a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
              Math.cos(phi1) * Math.cos(phi2) *
              Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
    
    // Angular distance in radians
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    // Distance in meters
    return EARTH_RADIUS_METERS * c;
}

/**
 * Creates a unique node ID from coordinates
 * Used to ensure consistent node identification across the graph
 * 
 * @param {number} lon - Longitude
 * @param {number} lat - Latitude
 * @returns {string} - Unique node identifier
 */
function createNodeId(lon, lat) {
    // Round to 7 decimal places (≈1.1cm precision) to handle floating point issues
    return `${lon.toFixed(7)}_${lat.toFixed(7)}`;
}

/**
 * Parses a node ID back into coordinates
 * @param {string} nodeId - Node identifier
 * @returns {{lon: number, lat: number}} - Coordinates
 */
function parseNodeId(nodeId) {
    const [lon, lat] = nodeId.split('_').map(Number);
    return { lon, lat };
}

module.exports = {
    haversineDistance,
    createNodeId,
    parseNodeId,
    EARTH_RADIUS_METERS
};
