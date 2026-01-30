/**
 * =============================================================================
 * A* + BEE COLONY OPTIMIZATION (BCO) HYBRID ALGORITHM
 * =============================================================================
 * 
 * ALGORITHM OVERVIEW:
 * This hybrid approach combines A* pathfinding with Bee Colony Optimization
 * to find optimal routes. BCO is a swarm intelligence meta-heuristic inspired
 * by the foraging behavior of honey bees.
 * 
 * WHY HYBRID? (VIVA EXPLANATION):
 * 
 * | Aspect          | Pure A*                     | A* + BCO Hybrid             |
 * |-----------------|-----------------------------|-----------------------------|
 * | Exploration     | Single path expansion       | Multiple parallel paths     |
 * | Local Optima    | Can get stuck               | Avoids via randomization    |
 * | Adaptability    | Fixed heuristic             | Dynamic path refinement     |
 * | Real-world      | Static roads                | Traffic/dynamic weights     |
 * 
 * BEE COLONY OPTIMIZATION PHASES:
 * 
 * 1. FORWARD PASS (Scout Bees):
 *    - Multiple "bees" explore different paths using modified A* with randomness
 *    - Each bee constructs a solution with probabilistic neighbor selection
 * 
 * 2. BACKWARD PASS (Evaluation):
 *    - Evaluate the quality of each path found
 *    - Calculate fitness based on distance and nodes explored
 * 
 * 3. WAGGLE DANCE (Communication):
 *    - Good paths are reinforced (similar to pheromone in ACO)
 *    - Guide future explorations toward promising regions
 * 
 * 4. RECRUITMENT:
 *    - Best paths recruit more bees for local search
 *    - Exploit vs Explore balance
 * 
 * IMPLEMENTATION DETAILS:
 * - Uses A* as the base pathfinding with modified neighbor selection
 * - Multiple iterations refine the solution
 * - Combines deterministic A* quality with BCO's exploration capability
 * 
 * TIME COMPLEXITY: O(k * (V + E) log V) where k = number of iterations
 * SPACE COMPLEXITY: O(V) for each bee's search state
 */

const { haversineDistance } = require('../utils/geo');

/**
 * Min-Heap Priority Queue for BCO-A*
 */
class BCOMinHeap {
    constructor() {
        this.heap = [];
    }

    parent(i) { return Math.floor((i - 1) / 2); }
    leftChild(i) { return 2 * i + 1; }
    rightChild(i) { return 2 * i + 2; }

    swap(i, j) {
        [this.heap[i], this.heap[j]] = [this.heap[j], this.heap[i]];
    }

    insert(nodeId, fScore, gScore) {
        this.heap.push({ nodeId, fScore, gScore });
        this.bubbleUp(this.heap.length - 1);
    }

    bubbleUp(i) {
        while (i > 0 && this.heap[this.parent(i)].fScore > this.heap[i].fScore) {
            this.swap(i, this.parent(i));
            i = this.parent(i);
        }
    }

    extractMin() {
        if (this.heap.length === 0) return null;
        if (this.heap.length === 1) return this.heap.pop();

        const min = this.heap[0];
        this.heap[0] = this.heap.pop();
        this.bubbleDown(0);
        return min;
    }

    bubbleDown(i) {
        let minIndex = i;
        const left = this.leftChild(i);
        const right = this.rightChild(i);

        if (left < this.heap.length &&
            this.heap[left].fScore < this.heap[minIndex].fScore) {
            minIndex = left;
        }
        if (right < this.heap.length &&
            this.heap[right].fScore < this.heap[minIndex].fScore) {
            minIndex = right;
        }
        if (minIndex !== i) {
            this.swap(i, minIndex);
            this.bubbleDown(minIndex);
        }
    }

    isEmpty() { return this.heap.length === 0; }
    size() { return this.heap.length; }
}

/**
 * Bee Class - Represents a single artificial bee
 */
class Bee {
    constructor(id, randomFactor = 0.1) {
        this.id = id;
        this.path = [];
        this.distance = Infinity;
        this.nodesExplored = 0;
        this.fitness = 0;
        this.randomFactor = randomFactor; // Probability of choosing non-optimal neighbor
    }

    /**
     * Calculate fitness score (higher is better)
     * Combines distance quality with exploration efficiency
     */
    calculateFitness(maxDistance) {
        if (this.distance === Infinity) {
            this.fitness = 0;
            return;
        }
        // Fitness is inverse of distance (normalized) + efficiency bonus
        const distanceScore = 1 - (this.distance / maxDistance);
        const efficiencyScore = 1 / (1 + this.nodesExplored / 1000);
        this.fitness = 0.7 * distanceScore + 0.3 * efficiencyScore;
    }
}

/**
 * BCO-Enhanced A* Algorithm
 * 
 * @param {string} sourceNode - Starting node ID
 * @param {string} targetNode - Destination node ID
 * @param {Object} nodes - Graph nodes: { nodeId: { lat, lon }, ... }
 * @param {Object} adjacencyList - Graph edges: { nodeId: [{ to, weight }, ...], ... }
 * @param {Object} options - BCO parameters
 * @returns {Object} - { path, distance, nodesExplored, iterations }
 */
function bcoAStar(sourceNode, targetNode, nodes, adjacencyList, options = {}) {
    // BCO Parameters
    const numBees = options.numBees || 5;           // Number of artificial bees
    const numIterations = options.numIterations || 3; // BCO iterations
    const randomFactor = options.randomFactor || 0.15; // Exploration probability
    const eliteRatio = options.eliteRatio || 0.4;    // Top performers for recruitment

    if (!targetNode) {
        throw new Error('BCO-A* requires a target node');
    }

    const targetCoords = nodes[targetNode];
    if (!targetCoords) {
        throw new Error(`Target node ${targetNode} not found in graph`);
    }

    // Heuristic function (same as A*)
    function heuristic(nodeId) {
        const nodeCoords = nodes[nodeId];
        return haversineDistance(
            nodeCoords.lat, nodeCoords.lon,
            targetCoords.lat, targetCoords.lon
        );
    }

    // Pheromone-like path memory (reinforcement learning aspect)
    const pathMemory = {};
    let totalNodesExplored = 0;

    /**
     * Single bee forward pass - Modified A* with stochastic selection
     */
    function beeForwardPass(bee) {
        const gScore = {};
        const fScore = {};
        const parent = {};
        const closedSet = new Set();
        const openSet = new BCOMinHeap();

        for (const nodeId in nodes) {
            gScore[nodeId] = Infinity;
            fScore[nodeId] = Infinity;
            parent[nodeId] = null;
        }

        gScore[sourceNode] = 0;
        fScore[sourceNode] = heuristic(sourceNode);
        openSet.insert(sourceNode, fScore[sourceNode], 0);

        while (!openSet.isEmpty()) {
            const { nodeId: current } = openSet.extractMin();

            if (closedSet.has(current)) continue;
            closedSet.add(current);
            bee.nodesExplored++;

            if (current === targetNode) {
                // Reconstruct path
                const path = [];
                let node = targetNode;
                while (node !== null) {
                    path.unshift(node);
                    node = parent[node];
                }
                bee.path = path;
                bee.distance = gScore[targetNode];
                return;
            }

            if (!adjacencyList[current]) continue;

            // Get all neighbors with their scores
            const neighbors = [];
            for (const edge of adjacencyList[current]) {
                const neighbor = edge.to;
                if (closedSet.has(neighbor)) continue;

                const tentativeG = gScore[current] + edge.weight;
                const h = heuristic(neighbor);
                const f = tentativeG + h;

                // Check path memory for reinforcement
                const memoryKey = `${current}-${neighbor}`;
                const memoryBonus = pathMemory[memoryKey] ? pathMemory[memoryKey] * 0.1 : 0;

                neighbors.push({
                    nodeId: neighbor,
                    edge,
                    tentativeG,
                    f: f - memoryBonus, // Better paths get lower f-score
                    weight: edge.weight
                });
            }

            // Sort by f-score
            neighbors.sort((a, b) => a.f - b.f);

            // BCO: Probabilistic selection with bias toward better neighbors
            for (let i = 0; i < neighbors.length; i++) {
                const n = neighbors[i];

                // Apply stochastic selection for non-best neighbors
                if (i > 0 && Math.random() < bee.randomFactor) {
                    // Skip this neighbor with some probability (exploration)
                    continue;
                }

                if (n.tentativeG < gScore[n.nodeId]) {
                    parent[n.nodeId] = current;
                    gScore[n.nodeId] = n.tentativeG;
                    fScore[n.nodeId] = n.tentativeG + heuristic(n.nodeId);
                    openSet.insert(n.nodeId, fScore[n.nodeId], n.tentativeG);
                }
            }
        }

        // No path found
        bee.path = [];
        bee.distance = Infinity;
    }

    /**
     * Update path memory based on successful paths (waggle dance)
     */
    function updatePathMemory(bee, reinforcement) {
        if (bee.path.length < 2) return;

        for (let i = 0; i < bee.path.length - 1; i++) {
            const key = `${bee.path[i]}-${bee.path[i + 1]}`;
            pathMemory[key] = (pathMemory[key] || 0) + reinforcement;
        }
    }

    console.log(`BCO-A*: Starting with ${numBees} bees, ${numIterations} iterations`);

    let bestPath = null;
    let bestDistance = Infinity;
    let bestNodesExplored = 0;

    // BCO Main Loop
    for (let iter = 0; iter < numIterations; iter++) {
        const bees = [];

        // Create bees with varying random factors
        for (let i = 0; i < numBees; i++) {
            const rf = randomFactor * (1 + (i / numBees) * 0.5); // Varying exploration
            bees.push(new Bee(i, rf));
        }

        // Forward pass - Each bee explores
        for (const bee of bees) {
            beeForwardPass(bee);
            totalNodesExplored += bee.nodesExplored;
        }

        // Calculate fitness
        const maxDist = Math.max(...bees.map(b => b.distance === Infinity ? 0 : b.distance));
        for (const bee of bees) {
            bee.calculateFitness(maxDist * 1.5);
        }

        // Sort by fitness (descending)
        bees.sort((a, b) => b.fitness - a.fitness);

        // Update best solution
        for (const bee of bees) {
            if (bee.distance < bestDistance) {
                bestPath = bee.path;
                bestDistance = bee.distance;
                bestNodesExplored = bee.nodesExplored;
            }
        }

        // Waggle dance - Reinforce good paths
        const eliteCount = Math.ceil(numBees * eliteRatio);
        for (let i = 0; i < eliteCount; i++) {
            const reinforcement = (eliteCount - i) / eliteCount; // Stronger for better bees
            updatePathMemory(bees[i], reinforcement);
        }

        console.log(`BCO-A* Iteration ${iter + 1}: Best distance = ${bestDistance.toFixed(2)}m`);
    }

    console.log(`BCO-A*: Completed. Best path: ${bestPath?.length || 0} nodes, ${bestDistance.toFixed(2)}m`);
    console.log(`BCO-A*: Total nodes explored across all bees: ${totalNodesExplored}`);

    return {
        path: bestPath,
        distance: bestDistance,
        nodesExplored: totalNodesExplored,
        iterations: numIterations,
        beesUsed: numBees
    };
}

/**
 * BCO-A* to find path to nearest hospital
 */
function bcoAStarToNearestHospital(sourceNode, hospitalNodes, nodes, adjacencyList, options = {}) {
    let bestPath = null;
    let bestDistance = Infinity;
    let bestHospital = null;
    let totalNodesExplored = 0;

    for (const hospital of hospitalNodes) {
        try {
            const result = bcoAStar(sourceNode, hospital, nodes, adjacencyList, options);
            totalNodesExplored += result.nodesExplored;

            if (result.path && result.distance < bestDistance) {
                bestPath = result.path;
                bestDistance = result.distance;
                bestHospital = hospital;
            }
        } catch (e) {
            console.log(`BCO-A*: Error finding path to hospital ${hospital}: ${e.message}`);
        }
    }

    return {
        path: bestPath,
        distance: bestDistance,
        hospital: bestHospital,
        nodesExplored: totalNodesExplored
    };
}

module.exports = {
    bcoAStar,
    bcoAStarToNearestHospital
};
