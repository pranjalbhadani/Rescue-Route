/**
 * =============================================================================
 * A* (A-STAR) SHORTEST PATH ALGORITHM
 * =============================================================================
 * 
 * ALGORITHM OVERVIEW:
 * A* is an informed search algorithm that uses heuristics to guide the search
 * towards the goal, potentially exploring fewer nodes than Dijkstra.
 * 
 * KEY DIFFERENCE FROM DIJKSTRA (VIVA EXPLANATION):
 * 
 * | Aspect          | Dijkstra                    | A*                              |
 * |-----------------|-----------------------------|---------------------------------|
 * | Priority        | g(n) = distance from start  | f(n) = g(n) + h(n)              |
 * | Heuristic       | None (uninformed)           | h(n) = estimate to goal         |
 * | Nodes Explored  | All nodes up to target      | Fewer (guided by heuristic)     |
 * | When to use     | Unknown/multiple targets    | Single known target             |
 * 
 * FORMAL DEFINITIONS:
 * - g(n) = actual cost from start to node n
 * - h(n) = heuristic estimate from n to goal (straight-line distance)
 * - f(n) = g(n) + h(n) = estimated total cost through n
 * 
 * WHY A* IS FASTER:
 * The heuristic "pulls" the search towards the goal. Instead of expanding
 * nodes uniformly (like Dijkstra), A* prioritizes nodes that appear closer
 * to the target.
 * 
 * HEURISTIC REQUIREMENTS FOR OPTIMALITY:
 * 
 * 1. ADMISSIBILITY: h(n) must never OVERESTIMATE the true cost
 *    - Haversine (straight-line) distance ≤ actual road distance
 *    - Why? You can't travel shorter than a straight line
 *    - If admissible: A* finds OPTIMAL path (guaranteed!)
 * 
 * 2. CONSISTENCY (Monotonicity): h(n) ≤ cost(n, n') + h(n')
 *    - Heuristic obeys triangle inequality
 *    - Ensures nodes are not re-expanded
 *    - Haversine is consistent because distances follow triangle inequality
 * 
 * OPTIMALITY PROOF INTUITION:
 * - A* expands nodes in order of f(n) = g(n) + h(n)
 * - When goal is expanded, its g(goal) = actual shortest path cost
 * - Any other path would have f(n) ≥ g(goal) for all unexpanded nodes
 * - Therefore, no unexpanded path can be shorter
 * 
 * TIME COMPLEXITY: O((V + E) log V) - same as Dijkstra in worst case
 * - But often much better in practice due to fewer nodes explored
 * - Best case: O(d log d) where d is the depth of the solution
 * 
 * SPACE COMPLEXITY: O(V) - for storing g, f, parent, and priority queue
 */

const { haversineDistance } = require('../utils/geo');

/**
 * Min-Heap Priority Queue for A*
 * Same as Dijkstra's, but orders by f(n) = g(n) + h(n)
 */
class AStarMinHeap {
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
 * A* Algorithm Implementation
 * 
 * @param {string} sourceNode - Starting node ID
 * @param {string} targetNode - Destination node ID (REQUIRED for A*)
 * @param {Object} nodes - Graph nodes: { nodeId: { lat, lon }, ... }
 * @param {Object} adjacencyList - Graph edges: { nodeId: [{ to, weight }, ...], ... }
 * @returns {Object} - { path, distance, nodesExplored }
 * 
 * ALGORITHM STEPS:
 * 1. Initialize g(source) = 0, f(source) = h(source)
 * 2. Add source to open set (priority queue)
 * 3. While open set not empty:
 *    a. Extract node with minimum f(n)
 *    b. If target reached, reconstruct path
 *    c. For each neighbor:
 *       - Calculate tentative g score
 *       - If better than known g score:
 *         - Update g and f scores
 *         - Update parent
 *         - Add to open set
 */
function astar(sourceNode, targetNode, nodes, adjacencyList) {
    // Validate target (A* requires a target for heuristic)
    if (!targetNode) {
        throw new Error('A* requires a target node for heuristic calculation');
    }

    // Get target coordinates for heuristic calculation
    const targetCoords = nodes[targetNode];
    if (!targetCoords) {
        throw new Error(`Target node ${targetNode} not found in graph`);
    }

    /**
     * HEURISTIC FUNCTION
     * Uses Haversine (straight-line) distance to the goal
     * 
     * WHY HAVERSINE IS ADMISSIBLE (VIVA EXPLANATION):
     * - Haversine gives the shortest possible distance (great-circle arc)
     * - Any actual road path must be ≥ straight-line distance
     * - Therefore, h(n) ≤ actual cost: ADMISSIBLE ✓
     * 
     * WHY HAVERSINE IS CONSISTENT:
     * - For any edge (n, n'), we have: h(n) ≤ dist(n, n') + h(n')
     * - This is the triangle inequality, which geographic distances obey
     * - Therefore, h is CONSISTENT ✓
     */
    function heuristic(nodeId) {
        const nodeCoords = nodes[nodeId];
        return haversineDistance(
            nodeCoords.lat, nodeCoords.lon,
            targetCoords.lat, targetCoords.lon
        );
    }

    // =========================================================================
    // INITIALIZATION
    // =========================================================================

    // g(n): cost from start to n (actual distance traveled)
    const gScore = {};

    // f(n): estimated total cost = g(n) + h(n)
    const fScore = {};

    // Parent pointers for path reconstruction
    const parent = {};

    // Closed set: nodes whose optimal path has been found
    const closedSet = new Set();

    // Open set: priority queue ordered by f(n)
    const openSet = new AStarMinHeap();

    // Track which nodes are in open set (for efficiency)
    const inOpenSet = new Set();

    // Counter for comparison with Dijkstra
    let nodesExplored = 0;

    // Initialize all scores to infinity
    for (const nodeId in nodes) {
        gScore[nodeId] = Infinity;
        fScore[nodeId] = Infinity;
        parent[nodeId] = null;
    }

    // Source node initialization
    gScore[sourceNode] = 0;
    fScore[sourceNode] = heuristic(sourceNode);  // f = 0 + h(source)
    openSet.insert(sourceNode, fScore[sourceNode], 0);
    inOpenSet.add(sourceNode);

    console.log(`A*: Starting from ${sourceNode} to ${targetNode}`);
    console.log(`A*: Initial heuristic estimate: ${fScore[sourceNode].toFixed(2)}m`);

    // =========================================================================
    // MAIN LOOP
    // =========================================================================

    while (!openSet.isEmpty()) {
        // Extract node with minimum f(n) - KEY DIFFERENCE FROM DIJKSTRA
        const { nodeId: current, gScore: currentG } = openSet.extractMin();
        inOpenSet.delete(current);

        // Skip if already processed (stale entry)
        if (closedSet.has(current)) continue;

        // Move to closed set
        closedSet.add(current);
        nodesExplored++;

        // =====================================================================
        // GOAL TEST
        // =====================================================================
        if (current === targetNode) {
            console.log(`A*: Target reached after exploring ${nodesExplored} nodes!`);

            // Reconstruct path
            const path = [];
            let node = targetNode;
            while (node !== null) {
                path.unshift(node);
                node = parent[node];
            }

            return {
                path,
                distance: gScore[targetNode],
                nodesExplored
            };
        }

        // Skip if no outgoing edges
        if (!adjacencyList[current]) continue;

        // =====================================================================
        // EXPLORE NEIGHBORS
        // =====================================================================

        for (const edge of adjacencyList[current]) {
            const neighbor = edge.to;

            // Skip nodes already in closed set
            if (closedSet.has(neighbor)) continue;

            /**
             * TENTATIVE G SCORE
             * Cost to reach neighbor through current node
             */
            const tentativeG = gScore[current] + edge.weight;

            /**
             * BETTER PATH CHECK
             * Only update if we found a shorter path to this neighbor
             */
            if (tentativeG < gScore[neighbor]) {
                // Found a better path! Update scores
                parent[neighbor] = current;
                gScore[neighbor] = tentativeG;
                fScore[neighbor] = tentativeG + heuristic(neighbor);

                // Add to open set if not already there
                // Note: We may add duplicates, but they'll be skipped via closedSet
                if (!closedSet.has(neighbor)) {
                    openSet.insert(neighbor, fScore[neighbor], tentativeG);
                    inOpenSet.add(neighbor);
                }
            }
        }
    }

    // Target not reachable
    console.log(`A*: No path found from ${sourceNode} to ${targetNode}`);
    return {
        path: null,
        distance: Infinity,
        nodesExplored
    };
}

/**
 * A* to find path to nearest hospital
 * 
 * NOTE: When target is unknown (multiple hospitals), A* loses its advantage
 * because we can't compute an effective heuristic. We fall back to trying
 * each hospital and finding the shortest overall path.
 * 
 * OPTIMIZATION: Could use "closest hospital as the crow flies" as heuristic
 * for the nearest hospital search, but this is less commonly needed.
 */
function astarToNearestHospital(sourceNode, hospitalNodes, nodes, adjacencyList) {
    let bestPath = null;
    let bestDistance = Infinity;
    let bestHospital = null;
    let totalNodesExplored = 0;

    // For each hospital, find path and keep the shortest
    // This is less efficient than multi-target A*, but clearer for demonstration
    for (const hospital of hospitalNodes) {
        try {
            const result = astar(sourceNode, hospital, nodes, adjacencyList);
            totalNodesExplored += result.nodesExplored;

            if (result.path && result.distance < bestDistance) {
                bestPath = result.path;
                bestDistance = result.distance;
                bestHospital = hospital;
            }
        } catch (e) {
            console.log(`A*: Error finding path to hospital ${hospital}: ${e.message}`);
        }
    }

    return {
        path: bestPath,
        distance: bestDistance,
        hospital: bestHospital,
        nodesExplored: totalNodesExplored
    };
}

/**
 * Compare A* vs Dijkstra Performance
 * Useful for viva demonstration
 */
function compareWithDijkstra(sourceNode, targetNode, nodes, adjacencyList, dijkstraFunc) {
    console.log('\n========= A* vs Dijkstra Comparison =========');

    // Run Dijkstra
    const dijkstraStart = Date.now();
    const dijkstraResult = dijkstraFunc(sourceNode, targetNode, nodes, adjacencyList);
    const dijkstraTime = Date.now() - dijkstraStart;

    // Run A*
    const astarStart = Date.now();
    const astarResult = astar(sourceNode, targetNode, nodes, adjacencyList);
    const astarTime = Date.now() - astarStart;

    console.log(`Dijkstra: ${dijkstraResult.nodesExplored} nodes explored in ${dijkstraTime}ms`);
    console.log(`A*:       ${astarResult.nodesExplored} nodes explored in ${astarTime}ms`);
    console.log(`A* explored ${((1 - astarResult.nodesExplored / dijkstraResult.nodesExplored) * 100).toFixed(1)}% fewer nodes`);
    console.log(`Both found path with distance: ${dijkstraResult.distance.toFixed(2)}m`);
    console.log('===============================================\n');

    return {
        dijkstra: { ...dijkstraResult, time: dijkstraTime },
        astar: { ...astarResult, time: astarTime },
        nodeReduction: ((1 - astarResult.nodesExplored / dijkstraResult.nodesExplored) * 100).toFixed(1) + '%'
    };
}

module.exports = {
    astar,
    astarToNearestHospital,
    compareWithDijkstra
};
