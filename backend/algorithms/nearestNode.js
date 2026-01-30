/**
 * =============================================================================
 * NEAREST NODE SEARCH ALGORITHM
 * =============================================================================
 * 
 * PURPOSE (VIVA EXPLANATION):
 * When a user provides their GPS location (e.g., "28.61, 77.20"), this location
 * almost never lies exactly on a road intersection (graph node). We need to
 * find the closest node in our road network graph to serve as the starting
 * point for routing.
 * 
 * WHY THIS IS NECESSARY:
 * - User's GPS coordinates are arbitrary points on Earth
 * - Our graph only contains road intersections as nodes
 * - We need to "snap" the user's location to the nearest road intersection
 * - This is called "map matching" in GIS terminology
 * 
 * ALGORITHM:
 * Linear scan over all nodes, computing Haversine distance to each one.
 * Return the node with minimum distance.
 * 
 * WHY LINEAR SCAN AND NOT SPATIAL INDEXING (R-Tree, KD-Tree)?
 * - Simpler implementation for academic demonstration
 * - Sufficient for moderate graph sizes (< 100,000 nodes)
 * - For production, spatial indexing would reduce from O(V) to O(log V)
 * 
 * TIME COMPLEXITY: O(V) where V = number of nodes
 * - We visit each node exactly once
 * - Haversine distance is O(1): O(V) × O(1) = O(V)
 * 
 * SPACE COMPLEXITY: O(1)
 * - Only storing best node and distance (constant extra space)
 */

const { haversineDistance } = require('../utils/geo');

/**
 * Find the nearest node in the graph to a given GPS coordinate
 * 
 * @param {number} lat - Latitude of the query point (user's location)
 * @param {number} lon - Longitude of the query point (user's location)
 * @param {Object} nodes - Graph nodes object: { nodeId: { lat, lon }, ... }
 * @returns {Object} - { nodeId: string, distance: number } or null if graph is empty
 * 
 * ALGORITHM STEPS:
 * 1. Initialize minimum distance as infinity, best node as null
 * 2. For each node in the graph:
 *    a. Compute Haversine distance from query point to node
 *    b. If distance < current minimum, update minimum and best node
 * 3. Return best node and its distance
 * 
 * VIVA TIP: This is a classic "minimum finding" problem with O(V) complexity
 */
function findNearestNode(lat, lon, nodes) {
    // Edge case: empty graph
    if (!nodes || Object.keys(nodes).length === 0) {
        console.error('Error: No nodes in graph for nearest node search');
        return null;
    }

    let minDistance = Infinity;  // Initialize with infinity
    let nearestNodeId = null;

    /**
     * LINEAR SCAN: Iterate through all nodes
     * Why not break early? We need to check ALL nodes to guarantee finding
     * the true minimum. No early termination is possible.
     */
    for (const nodeId in nodes) {
        const node = nodes[nodeId];

        // Compute Haversine distance (great-circle distance on Earth's surface)
        const distance = haversineDistance(lat, lon, node.lat, node.lon);

        // Update minimum if this node is closer
        if (distance < minDistance) {
            minDistance = distance;
            nearestNodeId = nodeId;
        }
    }

    console.log(`Nearest node search: Found node ${nearestNodeId} at ${minDistance.toFixed(2)}m from query point`);

    return {
        nodeId: nearestNodeId,
        distance: minDistance
    };
}

/**
 * Find k nearest nodes to a given location
 * Useful for fallback routing or multi-option selection
 * 
 * TIME COMPLEXITY: O(V log k) using a max-heap for top-k selection
 * For simplicity, using O(V log V) sort here
 * 
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @param {Object} nodes - Graph nodes
 * @param {number} k - Number of nearest nodes to return
 * @returns {Array} - Array of { nodeId, distance } sorted by distance
 */
function findKNearestNodes(lat, lon, nodes, k = 5) {
    if (!nodes || Object.keys(nodes).length === 0) {
        return [];
    }

    // Compute distances to all nodes
    const distances = [];
    for (const nodeId in nodes) {
        const node = nodes[nodeId];
        distances.push({
            nodeId,
            distance: haversineDistance(lat, lon, node.lat, node.lon)
        });
    }

    // Sort by distance and return top k
    distances.sort((a, b) => a.distance - b.distance);
    return distances.slice(0, k);
}

module.exports = {
    findNearestNode,
    findKNearestNodes
};
