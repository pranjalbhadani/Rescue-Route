/**
 * =============================================================================
 * GRAPH BUILDER - Pre-process GeoJSON Roads into Graph Structure
 * =============================================================================
 * 
 * PURPOSE:
 * This script converts raw road data (GeoJSON format) into a graph structure
 * suitable for routing algorithms. The graph is saved as JSON for fast loading.
 * 
 * WHY PRE-PROCESS?
 * - Loading and parsing 80MB+ GeoJSON on every server start is slow
 * - Building the graph once and loading JSON is much faster
 * - Graph structure is optimized for Dijkstra/A* algorithms
 * 
 * GRAPH MODEL (VIVA EXPLANATION):
 * 
 * 1. ADJACENCY LIST REPRESENTATION
 *    - Each node maps to a list of outgoing edges
 *    - Space efficient for sparse graphs (roads are sparse)
 *    - O(degree) time to iterate neighbors (optimal for shortest path)
 * 
 *    Alternative: Adjacency Matrix
 *    - Would require O(V²) space (millions of nodes = terabytes!)
 *    - O(V) time to find neighbors (inefficient)
 *    - Not suitable for road networks
 * 
 * 2. NODES
 *    - Each unique coordinate in the road network is a node
 *    - Stored as { nodeId: { lat, lon } }
 *    - Node ID is derived from coordinates for consistency
 * 
 * 3. EDGES
 *    - Each road segment between two coordinates is an edge
 *    - Stored as { nodeId: [{ to, weight }, ...] }
 *    - Weight = Haversine distance in meters
 *    - UNDIRECTED: We add edges in both directions
 * 
 * 4. HOSPITALS
 *    - Pre-identified hospital locations
 *    - Stored separately for easy access during routing
 * 
 * INPUT: city-roads.geojson (LineString/MultiLineString features)
 * OUTPUT: graph.json (nodes, edges, hospitals, metadata)
 */

const fs = require('fs');
const path = require('path');

// Import geo utilities
const { haversineDistance, createNodeId } = require('./utils/geo');

/**
 * Build graph from GeoJSON road data
 * 
 * @param {string} geojsonPath - Path to city-roads.geojson
 * @returns {Object} - { nodes, adjacencyList, hospitals, metadata }
 */
function buildGraph(geojsonPath) {
    console.log('=== GRAPH BUILDER ===');
    console.log(`Reading GeoJSON from: ${geojsonPath}`);

    // =========================================================================
    // LOAD AND PARSE GEOJSON
    // =========================================================================

    const startTime = Date.now();
    const geojsonContent = fs.readFileSync(geojsonPath, 'utf-8');
    console.log(`GeoJSON loaded in ${Date.now() - startTime}ms`);

    const parseStart = Date.now();
    const geojson = JSON.parse(geojsonContent);
    console.log(`GeoJSON parsed in ${Date.now() - parseStart}ms`);
    console.log(`Total features: ${geojson.features.length}`);

    // =========================================================================
    // INITIALIZE GRAPH DATA STRUCTURES
    // =========================================================================

    // Nodes: { nodeId: { lat, lon } }
    const nodes = {};

    // Adjacency List: { nodeId: [{ to, weight }, ...] }
    const adjacencyList = {};

    // Edge set to avoid duplicates
    const edgeSet = new Set();

    // Statistics
    let totalEdges = 0;
    let totalDistance = 0;
    let processedFeatures = 0;
    let skippedFeatures = 0;

    // =========================================================================
    // PROCESS EACH ROAD FEATURE
    // =========================================================================

    for (const feature of geojson.features) {
        const geometry = feature.geometry;

        // Skip non-road features (waterways, railways, etc.)
        const highway = feature.properties?.highway;
        if (!highway) {
            skippedFeatures++;
            continue;
        }

        // Skip certain highway types that aren't roads
        const skipTypes = ['construction', 'proposed', 'raceway'];
        if (skipTypes.includes(highway)) {
            skippedFeatures++;
            continue;
        }

        let coordinates = [];

        // Handle both LineString and MultiLineString
        if (geometry.type === 'LineString') {
            coordinates = [geometry.coordinates];
        } else if (geometry.type === 'MultiLineString') {
            coordinates = geometry.coordinates;
        } else {
            skippedFeatures++;
            continue;
        }

        // Process each line segment in the feature
        for (const lineCoords of coordinates) {
            // Iterate through consecutive coordinate pairs
            for (let i = 0; i < lineCoords.length - 1; i++) {
                const coord1 = lineCoords[i];
                const coord2 = lineCoords[i + 1];

                const lon1 = coord1[0], lat1 = coord1[1];
                const lon2 = coord2[0], lat2 = coord2[1];

                // Create unique node IDs
                const nodeId1 = createNodeId(lon1, lat1);
                const nodeId2 = createNodeId(lon2, lat2);

                // Skip self-loops
                if (nodeId1 === nodeId2) continue;

                // Add nodes if not exist
                if (!nodes[nodeId1]) {
                    nodes[nodeId1] = { lat: lat1, lon: lon1 };
                }
                if (!nodes[nodeId2]) {
                    nodes[nodeId2] = { lat: lat2, lon: lon2 };
                }

                // Calculate edge weight (Haversine distance)
                const weight = haversineDistance(lat1, lon1, lat2, lon2);

                // Create edge key for deduplication
                const edgeKey1 = `${nodeId1}|${nodeId2}`;
                const edgeKey2 = `${nodeId2}|${nodeId1}`;

                // Add edges in both directions (UNDIRECTED graph)
                if (!edgeSet.has(edgeKey1)) {
                    edgeSet.add(edgeKey1);
                    edgeSet.add(edgeKey2);

                    if (!adjacencyList[nodeId1]) adjacencyList[nodeId1] = [];
                    if (!adjacencyList[nodeId2]) adjacencyList[nodeId2] = [];

                    adjacencyList[nodeId1].push({ to: nodeId2, weight });
                    adjacencyList[nodeId2].push({ to: nodeId1, weight });

                    totalEdges++;
                    totalDistance += weight;
                }
            }
        }

        processedFeatures++;

        // Progress logging
        if (processedFeatures % 10000 === 0) {
            console.log(`Processed ${processedFeatures} features, ${Object.keys(nodes).length} nodes, ${totalEdges} edges`);
        }
    }

    // =========================================================================
    // IDENTIFY HOSPITAL NODES (DEMO - Using sample hospital coordinates)
    // =========================================================================

    /**
     * In a real application, hospital locations would come from:
     * 1. Separate hospital GeoJSON/CSV data
     * 2. OpenStreetMap amenity=hospital tags
     * 3. External API (Google Places, etc.)
     * 
     * For demonstration, we'll place hospitals at some key intersections
     * in the Delhi area (approximated from the data bounds)
     */

    // Define approximate hospital locations (Delhi area)
    const hospitalLocations = [
        { name: 'AIIMS Delhi', lat: 28.5672, lon: 77.2100 },
        { name: 'Safdarjung Hospital', lat: 28.5686, lon: 77.2063 },
        { name: 'Sir Ganga Ram Hospital', lat: 28.6401, lon: 77.1901 },
        { name: 'Apollo Hospital', lat: 28.5597, lon: 77.2500 },
        { name: 'Max Super Speciality', lat: 28.6328, lon: 77.2203 },
        { name: 'Fortis Hospital', lat: 28.5672, lon: 77.1822 },
        { name: 'Ram Manohar Lohia Hospital', lat: 28.6265, lon: 77.2070 },
        { name: 'GTB Hospital', lat: 28.6846, lon: 77.3157 },
        { name: 'Lok Nayak Hospital', lat: 28.6423, lon: 77.2404 },
        { name: 'Hindu Rao Hospital', lat: 28.6775, lon: 77.2105 }
    ];

    // Find nearest graph nodes for each hospital
    const { findNearestNode } = require('./algorithms/nearestNode');
    const hospitals = [];

    console.log('\nMapping hospitals to graph nodes:');
    for (const hospital of hospitalLocations) {
        const nearest = findNearestNode(hospital.lat, hospital.lon, nodes);
        if (nearest && nearest.distance < 1000) {  // Within 1km
            hospitals.push({
                nodeId: nearest.nodeId,
                name: hospital.name,
                lat: hospital.lat,
                lon: hospital.lon,
                distanceToNode: nearest.distance
            });
            console.log(`  ${hospital.name}: mapped to ${nearest.nodeId} (${nearest.distance.toFixed(0)}m away)`);
        }
    }

    // =========================================================================
    // COMPUTE METADATA AND SAVE
    // =========================================================================

    const metadata = {
        totalNodes: Object.keys(nodes).length,
        totalEdges: totalEdges,
        totalRoadDistance: totalDistance,
        averageEdgeLength: totalDistance / totalEdges,
        processedFeatures,
        skippedFeatures,
        hospitalCount: hospitals.length,
        createdAt: new Date().toISOString(),
        buildTimeMs: Date.now() - startTime
    };

    console.log('\n=== GRAPH STATISTICS ===');
    console.log(`Nodes: ${metadata.totalNodes.toLocaleString()}`);
    console.log(`Edges: ${metadata.totalEdges.toLocaleString()}`);
    console.log(`Total road distance: ${(metadata.totalRoadDistance / 1000).toFixed(2)} km`);
    console.log(`Average edge length: ${metadata.averageEdgeLength.toFixed(2)} m`);
    console.log(`Hospitals: ${metadata.hospitalCount}`);
    console.log(`Build time: ${metadata.buildTimeMs} ms`);

    return { nodes, adjacencyList, hospitals, metadata };
}

/**
 * Save graph to JSON file
 */
function saveGraph(graph, outputPath) {
    console.log(`\nSaving graph to: ${outputPath}`);
    const saveStart = Date.now();

    const jsonString = JSON.stringify(graph);
    fs.writeFileSync(outputPath, jsonString);

    const fileSizeBytes = Buffer.byteLength(jsonString, 'utf8');
    const fileSizeMB = (fileSizeBytes / (1024 * 1024)).toFixed(2);

    console.log(`Graph saved! Size: ${fileSizeMB} MB, Time: ${Date.now() - saveStart}ms`);
}

/**
 * Main execution
 */
function main() {
    const geojsonPath = path.join(__dirname, '..', 'data', 'city-roads.geojson');
    const outputPath = path.join(__dirname, 'graph.json');

    console.log('===================================');
    console.log('SMART AMBULANCE ROUTING - GRAPH BUILDER');
    console.log('===================================\n');

    try {
        const graph = buildGraph(geojsonPath);
        saveGraph(graph, outputPath);
        console.log('\n✓ Graph built successfully!');
        console.log('You can now start the server with: node server.js');
    } catch (error) {
        console.error('Error building graph:', error.message);
        process.exit(1);
    }
}

// Run if called directly
if (require.main === module) {
    main();
}

module.exports = { buildGraph, saveGraph };
