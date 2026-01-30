/**
 * =============================================================================
 * SMART AMBULANCE ROUTING - EXPRESS SERVER
 * =============================================================================
 * 
 * PROJECT OVERVIEW (VIVA EXPLANATION):
 * This is a Graph-Theory based routing backend for ambulance dispatch.
 * The server provides shortest-path routing using Dijkstra and A* algorithms,
 * implemented from scratch without external routing libraries.
 * 
 * KEY COMPONENTS:
 * 1. PRE-PROCESSED GRAPH: Road network stored as adjacency list
 * 2. NEAREST NODE SEARCH: Map GPS coordinates to graph nodes
 * 3. DIJKSTRA'S ALGORITHM: Find shortest path to hospitals
 * 4. A* ALGORITHM: Optimized routing with heuristic
 * 
 * API ENDPOINTS:
 * POST /route - Compute route from user location to nearest hospital
 * GET /graph/stats - Get graph statistics
 * GET /hospitals - Get list of hospitals
 * GET /health - Health check
 * 
 * WHY NODE.JS + EXPRESS?
 * - Lightweight and fast for I/O operations
 * - Easy to prototype and demonstrate
 * - JSON-native (ideal for graph data)
 * - Asynchronous handling of requests
 * 
 * =============================================================================
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

// Import graph algorithms
const { findNearestNode } = require('./algorithms/nearestNode');
const { dijkstra, dijkstraToNearestHospital } = require('./algorithms/dijkstra');
const { astar, astarToNearestHospital, compareWithDijkstra } = require('./algorithms/astar');
const { bcoAStar, bcoAStarToNearestHospital } = require('./algorithms/beeColonyAStar');

// =========================================================================
// SERVER CONFIGURATION
// =========================================================================

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());  // Enable CORS for frontend
app.use(express.json());  // Parse JSON bodies

// =========================================================================
// LOAD GRAPH DATA
// =========================================================================

let graphData = null;

/**
 * Load pre-processed graph from graph.json
 * This is loaded once at server startup for efficiency
 */
function loadGraph() {
    const graphPath = path.join(__dirname, 'graph.json');

    console.log('Loading graph data...');

    if (!fs.existsSync(graphPath)) {
        console.error('ERROR: graph.json not found!');
        console.error('Please run: node buildGraph.js');
        process.exit(1);
    }

    const loadStart = Date.now();
    const graphContent = fs.readFileSync(graphPath, 'utf-8');
    graphData = JSON.parse(graphContent);

    console.log(`Graph loaded in ${Date.now() - loadStart}ms`);
    console.log(`Nodes: ${graphData.metadata.totalNodes}`);
    console.log(`Edges: ${graphData.metadata.totalEdges}`);
    console.log(`Hospitals: ${graphData.hospitals.length}`);
}

// =========================================================================
// API ENDPOINTS
// =========================================================================

/**
 * POST /route
 * 
 * Main routing endpoint - finds optimal path from user location to nearest hospital
 * 
 * REQUEST BODY:
 * {
 *   "lat": 28.61,           // User's latitude
 *   "lon": 77.20,           // User's longitude
 *   "algorithm": "dijkstra" // or "astar"
 * }
 * 
 * RESPONSE:
 * {
 *   "success": true,
 *   "distance": 4235.7,           // Total distance in meters
 *   "route": [[77.20, 28.61], ...], // Array of [lon, lat] for Mapbox
 *   "hospital": "AIIMS Delhi",
 *   "algorithm": "dijkstra",
 *   "nodesExplored": 1523,
 *   "computeTimeMs": 45
 * }
 * 
 * ROUTING FLOW (VIVA EXPLANATION):
 * 1. Receive user's GPS coordinates
 * 2. Find nearest graph node (map matching)
 * 3. Run selected algorithm to find path to nearest hospital
 * 4. Convert path (node IDs) to coordinates for visualization
 * 5. Return route in format suitable for Mapbox display
 */
app.post('/route', (req, res) => {
    const startTime = Date.now();

    // Extract and validate request parameters
    const { lat, lon, algorithm = 'dijkstra' } = req.body;

    if (lat === undefined || lon === undefined) {
        return res.status(400).json({
            success: false,
            error: 'Missing required parameters: lat, lon'
        });
    }

    // Validate coordinates are in reasonable range
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        return res.status(400).json({
            success: false,
            error: 'Invalid coordinates: lat must be [-90, 90], lon must be [-180, 180]'
        });
    }

    // Validate algorithm choice
    if (!['dijkstra', 'astar'].includes(algorithm)) {
        return res.status(400).json({
            success: false,
            error: 'Invalid algorithm. Choose "dijkstra" or "astar"'
        });
    }

    console.log(`\n=== ROUTING REQUEST ===`);
    console.log(`Location: (${lat}, ${lon})`);
    console.log(`Algorithm: ${algorithm}`);

    try {
        // =====================================================================
        // STEP 1: Find Nearest Node (Map Matching)
        // =====================================================================

        const nearestResult = findNearestNode(lat, lon, graphData.nodes);

        if (!nearestResult) {
            return res.status(404).json({
                success: false,
                error: 'No graph nodes found near the specified location'
            });
        }

        console.log(`Nearest node: ${nearestResult.nodeId} (${nearestResult.distance.toFixed(0)}m away)`);

        // Check if user is too far from any road
        if (nearestResult.distance > 5000) {
            return res.status(404).json({
                success: false,
                error: `Location is ${nearestResult.distance.toFixed(0)}m from nearest road. Please provide a location closer to the road network.`
            });
        }

        // =====================================================================
        // STEP 2: Get Hospital Node IDs
        // =====================================================================

        const hospitalNodeIds = graphData.hospitals.map(h => h.nodeId);

        if (hospitalNodeIds.length === 0) {
            return res.status(500).json({
                success: false,
                error: 'No hospitals configured in the system'
            });
        }

        // =====================================================================
        // STEP 3: Run Selected Algorithm
        // =====================================================================

        let routeResult;

        if (algorithm === 'dijkstra') {
            /**
             * DIJKSTRA'S ALGORITHM
             * - Explores nodes in order of distance from source
             * - Finds nearest hospital automatically
             * - Guaranteed optimal solution
             */
            routeResult = dijkstraToNearestHospital(
                nearestResult.nodeId,
                hospitalNodeIds,
                graphData.nodes,
                graphData.adjacencyList
            );
        } else {
            /**
             * A* ALGORITHM
             * - Uses heuristic to guide search towards goal
             * - For multiple targets, we run A* to each and take best
             * - Still guaranteed optimal (heuristic is admissible)
             */
            routeResult = astarToNearestHospital(
                nearestResult.nodeId,
                hospitalNodeIds,
                graphData.nodes,
                graphData.adjacencyList
            );
        }

        // =====================================================================
        // STEP 4: Check if Path Found
        // =====================================================================

        if (!routeResult.path) {
            return res.status(404).json({
                success: false,
                error: 'No path found to any hospital. The location may be on a disconnected road segment.'
            });
        }

        // =====================================================================
        // STEP 5: Convert Node Path to Coordinates
        // =====================================================================

        /**
         * Convert node IDs to [lon, lat] coordinates for Mapbox
         * Mapbox uses GeoJSON format: [longitude, latitude]
         */
        const route = routeResult.path.map(nodeId => {
            const node = graphData.nodes[nodeId];
            return [node.lon, node.lat];
        });

        // Find hospital details
        const targetHospital = graphData.hospitals.find(h => h.nodeId === routeResult.hospital);

        const computeTimeMs = Date.now() - startTime;

        console.log(`Route found: ${route.length} waypoints, ${routeResult.distance.toFixed(0)}m`);
        console.log(`Hospital: ${targetHospital?.name || routeResult.hospital}`);
        console.log(`Nodes explored: ${routeResult.nodesExplored}`);
        console.log(`Compute time: ${computeTimeMs}ms`);

        // =====================================================================
        // STEP 6: Return Response
        // =====================================================================

        res.json({
            success: true,
            distance: Math.round(routeResult.distance),
            distanceKm: (routeResult.distance / 1000).toFixed(2),
            route: route,
            routeGeoJSON: {
                type: 'Feature',
                properties: {},
                geometry: {
                    type: 'LineString',
                    coordinates: route
                }
            },
            hospital: {
                name: targetHospital?.name || 'Unknown Hospital',
                nodeId: routeResult.hospital,
                location: targetHospital ? [targetHospital.lon, targetHospital.lat] : null
            },
            algorithm: algorithm,
            nodesExplored: routeResult.nodesExplored,
            computeTimeMs: computeTimeMs,
            userLocation: {
                original: [lon, lat],
                snappedTo: [graphData.nodes[nearestResult.nodeId].lon, graphData.nodes[nearestResult.nodeId].lat],
                snapDistance: Math.round(nearestResult.distance)
            }
        });

    } catch (error) {
        console.error('Routing error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error during route computation',
            details: error.message
        });
    }
});

/**
 * POST /route/compare
 * 
 * Compare Dijkstra vs A* performance for the same route
 * Useful for viva demonstration
 */
app.post('/route/compare', (req, res) => {
    const { lat, lon, targetHospitalIndex = 0 } = req.body;

    if (lat === undefined || lon === undefined) {
        return res.status(400).json({
            success: false,
            error: 'Missing required parameters: lat, lon'
        });
    }

    try {
        const nearestResult = findNearestNode(lat, lon, graphData.nodes);

        if (!nearestResult) {
            return res.status(404).json({
                success: false,
                error: 'No graph nodes found near the specified location'
            });
        }

        const targetHospital = graphData.hospitals[targetHospitalIndex];
        if (!targetHospital) {
            return res.status(400).json({
                success: false,
                error: `Hospital index ${targetHospitalIndex} not found`
            });
        }

        // Run comparison
        const comparison = compareWithDijkstra(
            nearestResult.nodeId,
            targetHospital.nodeId,
            graphData.nodes,
            graphData.adjacencyList,
            dijkstra
        );

        res.json({
            success: true,
            comparison: {
                dijkstra: {
                    distance: comparison.dijkstra.distance,
                    nodesExplored: comparison.dijkstra.nodesExplored,
                    timeMs: comparison.dijkstra.time
                },
                astar: {
                    distance: comparison.astar.distance,
                    nodesExplored: comparison.astar.nodesExplored,
                    timeMs: comparison.astar.time
                },
                nodeReduction: comparison.nodeReduction,
                hospital: targetHospital.name
            }
        });

    } catch (error) {
        console.error('Comparison error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * POST /route/all
 * 
 * Run ALL algorithms simultaneously and return comparison with best route
 * The server will determine the best algorithm based on:
 * - Distance (primary factor)
 * - Compute time (secondary factor)
 * - Nodes explored (efficiency metric)
 */
app.post('/route/all', (req, res) => {
    const startTime = Date.now();

    const { lat, lon } = req.body;

    if (lat === undefined || lon === undefined) {
        return res.status(400).json({
            success: false,
            error: 'Missing required parameters: lat, lon'
        });
    }

    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        return res.status(400).json({
            success: false,
            error: 'Invalid coordinates: lat must be [-90, 90], lon must be [-180, 180]'
        });
    }

    console.log(`\n=== ALL ALGORITHMS ROUTING REQUEST ===`);
    console.log(`Location: (${lat}, ${lon})`);

    try {
        // STEP 1: Find Nearest Node
        const nearestResult = findNearestNode(lat, lon, graphData.nodes);

        if (!nearestResult) {
            return res.status(404).json({
                success: false,
                error: 'No graph nodes found near the specified location'
            });
        }

        console.log(`Nearest node: ${nearestResult.nodeId} (${nearestResult.distance.toFixed(0)}m away)`);

        if (nearestResult.distance > 5000) {
            return res.status(404).json({
                success: false,
                error: `Location is ${nearestResult.distance.toFixed(0)}m from nearest road.`
            });
        }

        // STEP 2: Get Hospital Node IDs
        const hospitalNodeIds = graphData.hospitals.map(h => h.nodeId);

        if (hospitalNodeIds.length === 0) {
            return res.status(500).json({
                success: false,
                error: 'No hospitals configured in the system'
            });
        }

        // STEP 3: Run ALL algorithms
        const algorithms = {};

        // Dijkstra
        const dijkstraStart = Date.now();
        const dijkstraResult = dijkstraToNearestHospital(
            nearestResult.nodeId,
            hospitalNodeIds,
            graphData.nodes,
            graphData.adjacencyList
        );
        algorithms.dijkstra = {
            ...dijkstraResult,
            computeTimeMs: Date.now() - dijkstraStart,
            name: "Dijkstra's Algorithm"
        };

        // A*
        const astarStart = Date.now();
        const astarResult = astarToNearestHospital(
            nearestResult.nodeId,
            hospitalNodeIds,
            graphData.nodes,
            graphData.adjacencyList
        );
        algorithms.astar = {
            ...astarResult,
            computeTimeMs: Date.now() - astarStart,
            name: 'A* (A-Star) Algorithm'
        };

        // BCO-A* (Bee Colony Optimization + A*)
        const bcoStart = Date.now();
        const bcoResult = bcoAStarToNearestHospital(
            nearestResult.nodeId,
            hospitalNodeIds,
            graphData.nodes,
            graphData.adjacencyList,
            { numBees: 3, numIterations: 2 } // Optimized for speed
        );
        algorithms.bcoAstar = {
            ...bcoResult,
            computeTimeMs: Date.now() - bcoStart,
            name: 'A* + Bee Colony Optimization'
        };

        // STEP 4: Determine best algorithm
        // Scoring: Lower distance is better, with tie-breaker on compute time
        let bestAlgorithm = null;
        let bestScore = Infinity;

        for (const [algoName, result] of Object.entries(algorithms)) {
            if (result.path) {
                // Score = distance + (computeTime * 0.01) - lower is better
                // This slightly favors faster algorithms when distances are equal
                const score = result.distance + (result.computeTimeMs * 0.01);
                if (score < bestScore) {
                    bestScore = score;
                    bestAlgorithm = algoName;
                }
            }
        }

        if (!bestAlgorithm || !algorithms[bestAlgorithm].path) {
            return res.status(404).json({
                success: false,
                error: 'No path found to any hospital with any algorithm.'
            });
        }

        // STEP 5: Prepare response
        const bestResult = algorithms[bestAlgorithm];
        const route = bestResult.path.map(nodeId => {
            const node = graphData.nodes[nodeId];
            return [node.lon, node.lat];
        });

        const targetHospital = graphData.hospitals.find(h => h.nodeId === bestResult.hospital);

        // Build comparison data
        const comparison = {};
        for (const [algoName, result] of Object.entries(algorithms)) {
            const algoRoute = result.path ? result.path.map(nodeId => {
                const node = graphData.nodes[nodeId];
                return [node.lon, node.lat];
            }) : null;

            comparison[algoName] = {
                name: result.name,
                distance: result.path ? Math.round(result.distance) : null,
                distanceKm: result.path ? (result.distance / 1000).toFixed(2) : null,
                nodesExplored: result.nodesExplored,
                computeTimeMs: result.computeTimeMs,
                isBest: algoName === bestAlgorithm,
                route: algoRoute,
                routeGeoJSON: algoRoute ? {
                    type: 'Feature',
                    properties: { algorithm: algoName },
                    geometry: {
                        type: 'LineString',
                        coordinates: algoRoute
                    }
                } : null
            };
        }

        // Calculate relative performance
        const dijkstraNodes = algorithms.dijkstra.nodesExplored;
        for (const algoName of Object.keys(comparison)) {
            const algoNodes = algorithms[algoName].nodesExplored;
            if (dijkstraNodes > 0 && algoNodes > 0) {
                comparison[algoName].efficiencyVsDijkstra =
                    ((1 - algoNodes / dijkstraNodes) * 100).toFixed(1) + '%';
            }
        }

        const totalComputeTimeMs = Date.now() - startTime;

        console.log(`\n=== ALGORITHM COMPARISON RESULTS ===`);
        for (const [name, data] of Object.entries(comparison)) {
            console.log(`${name}: ${data.distanceKm || 'N/A'} km, ${data.nodesExplored} nodes, ${data.computeTimeMs}ms ${data.isBest ? '★ BEST' : ''}`);
        }
        console.log(`Best algorithm: ${bestAlgorithm}`);
        console.log(`Total compute time: ${totalComputeTimeMs}ms`);

        res.json({
            success: true,
            bestAlgorithm: bestAlgorithm,
            bestAlgorithmName: algorithms[bestAlgorithm].name,
            distance: Math.round(bestResult.distance),
            distanceKm: (bestResult.distance / 1000).toFixed(2),
            route: route,
            routeGeoJSON: {
                type: 'Feature',
                properties: {},
                geometry: {
                    type: 'LineString',
                    coordinates: route
                }
            },
            hospital: {
                name: targetHospital?.name || 'Unknown Hospital',
                nodeId: bestResult.hospital,
                location: targetHospital ? [targetHospital.lon, targetHospital.lat] : null
            },
            comparison: comparison,
            totalComputeTimeMs: totalComputeTimeMs,
            userLocation: {
                original: [lon, lat],
                snappedTo: [graphData.nodes[nearestResult.nodeId].lon, graphData.nodes[nearestResult.nodeId].lat],
                snapDistance: Math.round(nearestResult.distance)
            }
        });

    } catch (error) {
        console.error('All algorithms routing error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error during route computation',
            details: error.message
        });
    }
});

/**
 * GET /graph/stats
 * 
 * Return graph statistics for display/debugging
 */
app.get('/graph/stats', (req, res) => {
    res.json({
        success: true,
        stats: {
            ...graphData.metadata,
            hospitals: graphData.hospitals.length,
            memoryUsageMB: (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)
        }
    });
});

/**
 * GET /hospitals
 * 
 * Return list of all hospitals with their locations
 */
app.get('/hospitals', (req, res) => {
    const hospitals = graphData.hospitals.map(h => ({
        name: h.name,
        location: [h.lon, h.lat],
        nodeId: h.nodeId
    }));

    res.json({
        success: true,
        count: hospitals.length,
        hospitals: hospitals
    });
});

/**
 * GET /nearest-node
 * 
 * Debug endpoint to find nearest node for a location
 */
app.get('/nearest-node', (req, res) => {
    const { lat, lon } = req.query;

    if (!lat || !lon) {
        return res.status(400).json({
            success: false,
            error: 'Missing required query parameters: lat, lon'
        });
    }

    const result = findNearestNode(parseFloat(lat), parseFloat(lon), graphData.nodes);

    if (!result) {
        return res.status(404).json({
            success: false,
            error: 'No nodes found'
        });
    }

    const node = graphData.nodes[result.nodeId];
    const neighbors = graphData.adjacencyList[result.nodeId] || [];

    res.json({
        success: true,
        query: { lat: parseFloat(lat), lon: parseFloat(lon) },
        nearest: {
            nodeId: result.nodeId,
            location: [node.lon, node.lat],
            distance: result.distance,
            neighborCount: neighbors.length
        }
    });
});

/**
 * GET /health
 * 
 * Health check endpoint
 */
app.get('/health', (req, res) => {
    res.json({
        success: true,
        status: 'healthy',
        graphLoaded: graphData !== null,
        uptime: process.uptime()
    });
});

/**
 * GET /
 * 
 * Root endpoint with API documentation
 */
app.get('/', (req, res) => {
    res.json({
        name: 'Smart Ambulance Routing API',
        version: '2.0.0',
        description: 'Graph-theory based routing for ambulance dispatch with multi-algorithm comparison',
        endpoints: {
            'POST /route': 'Compute route to nearest hospital (single algorithm)',
            'POST /route/all': 'Run all algorithms and get best route with comparison',
            'POST /route/compare': 'Compare Dijkstra vs A* performance',
            'GET /hospitals': 'List all hospitals',
            'GET /graph/stats': 'Get graph statistics',
            'GET /nearest-node?lat=XX&lon=YY': 'Find nearest graph node',
            'GET /health': 'Health check'
        },
        algorithms: {
            dijkstra: 'Classic shortest path algorithm, O((V+E) log V)',
            astar: 'Heuristic-guided search, typically faster for single target',
            bcoAstar: 'A* + Bee Colony Optimization hybrid for swarm-based exploration'
        }
    });
});

// =========================================================================
// START SERVER
// =========================================================================

// Load graph and start server
loadGraph();

app.listen(PORT, () => {
    console.log('\n===========================================');
    console.log('🚑 SMART AMBULANCE ROUTING SERVER v2.0');
    console.log('===========================================');
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`\nAvailable endpoints:`);
    console.log(`  POST /route     - Single algorithm routing`);
    console.log(`  POST /route/all - Multi-algorithm comparison`);
    console.log(`  GET /hospitals  - List hospitals`);
    console.log(`  GET /graph/stats - Graph statistics`);
    console.log(`\nAlgorithms: Dijkstra, A*, BCO+A*`);
    console.log('===========================================\n');
});

module.exports = app;
