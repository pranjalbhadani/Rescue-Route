/**
 * =============================================================================
 * DIJKSTRA'S SHORTEST PATH ALGORITHM
 * =============================================================================
 * 
 * ALGORITHM OVERVIEW:
 * Dijkstra's algorithm finds the shortest path from a source node to all other
 * nodes in a weighted graph with NON-NEGATIVE edge weights.
 * 
 * WHY DIJKSTRA'S FOR AMBULANCE ROUTING? (VIVA EXPLANATION)
 * 
 * 1. CORRECTNESS:
 *    - Road distances are always positive (non-negative weights)
 *    - Algorithm guarantees OPTIMAL (shortest) path
 *    - Uses greedy approach: always expands the node with smallest distance
 * 
 * 2. WHY NOT BFS?
 *    - BFS finds shortest path by NUMBER OF EDGES, not by DISTANCE
 *    - Road segments have different lengths, so we need weighted shortest path
 * 
 * 3. WHY NOT BELLMAN-FORD?
 *    - Bellman-Ford handles negative edges, which we don't have
 *    - Bellman-Ford is O(V × E), slower than Dijkstra for our use case
 * 
 * 4. WHY NOT FLOYD-WARSHALL?
 *    - Floyd-Warshall finds ALL pairs shortest paths: O(V³)
 *    - We only need SINGLE SOURCE shortest path
 * 
 * GREEDY PROPERTY:
 * Once a node is "visited" (extracted from priority queue), its shortest
 * distance is finalized. This is because:
 * - We always process the unvisited node with minimum distance
 * - All edge weights are non-negative
 * - Any alternative path would be longer (includes the current min + something)
 * 
 * DATA STRUCTURES:
 * 1. Priority Queue (Min-Heap): Efficiently get node with minimum distance
 * 2. Distance Map: Track shortest known distance to each node
 * 3. Parent Map: Track predecessor for path reconstruction
 * 
 * TIME COMPLEXITY: O((V + E) log V)
 * - Each node extracted from queue once: O(V log V)
 * - Each edge relaxed at most once: O(E log V) for decrease-key operations
 * - Total: O(V log V + E log V) = O((V + E) log V)
 * 
 * SPACE COMPLEXITY: O(V + E)
 * - Distance array: O(V)
 * - Parent array: O(V)
 * - Priority queue: O(V) at most
 * - Adjacency list (input): O(V + E)
 */

/**
 * Simple Min-Heap Priority Queue Implementation
 * 
 * WHY IMPLEMENT OUR OWN?
 * - JavaScript doesn't have a built-in priority queue
 * - Demonstrates understanding of the data structure
 * - Critical for achieving O((V + E) log V) complexity
 * 
 * HEAP PROPERTY:
 * Parent node always has smaller value than children
 * This allows O(log V) extraction of minimum element
 */
class MinHeap {
    constructor() {
        this.heap = [];
    }

    /**
     * Get parent index: floor((i-1)/2)
     */
    parent(i) {
        return Math.floor((i - 1) / 2);
    }

    /**
     * Get left child index: 2i + 1
     */
    leftChild(i) {
        return 2 * i + 1;
    }

    /**
     * Get right child index: 2i + 2
     */
    rightChild(i) {
        return 2 * i + 2;
    }

    /**
     * Swap two elements in the heap
     */
    swap(i, j) {
        [this.heap[i], this.heap[j]] = [this.heap[j], this.heap[i]];
    }

    /**
     * Insert element into heap - O(log V)
     * Add at end, bubble up to maintain heap property
     */
    insert(nodeId, distance) {
        this.heap.push({ nodeId, distance });
        this.bubbleUp(this.heap.length - 1);
    }

    /**
     * Bubble up: Maintain heap property after insertion
     * Compare with parent, swap if smaller
     */
    bubbleUp(i) {
        while (i > 0 && this.heap[this.parent(i)].distance > this.heap[i].distance) {
            this.swap(i, this.parent(i));
            i = this.parent(i);
        }
    }

    /**
     * Extract minimum element - O(log V)
     * Remove root, move last element to root, bubble down
     */
    extractMin() {
        if (this.heap.length === 0) return null;
        if (this.heap.length === 1) return this.heap.pop();

        const min = this.heap[0];
        this.heap[0] = this.heap.pop();
        this.bubbleDown(0);
        return min;
    }

    /**
     * Bubble down: Maintain heap property after extraction
     * Compare with children, swap with smaller child
     */
    bubbleDown(i) {
        let minIndex = i;
        const left = this.leftChild(i);
        const right = this.rightChild(i);

        if (left < this.heap.length &&
            this.heap[left].distance < this.heap[minIndex].distance) {
            minIndex = left;
        }

        if (right < this.heap.length &&
            this.heap[right].distance < this.heap[minIndex].distance) {
            minIndex = right;
        }

        if (minIndex !== i) {
            this.swap(i, minIndex);
            this.bubbleDown(minIndex);
        }
    }

    /**
     * Check if heap is empty
     */
    isEmpty() {
        return this.heap.length === 0;
    }

    /**
     * Get size of heap
     */
    size() {
        return this.heap.length;
    }
}

/**
 * Dijkstra's Algorithm Implementation
 * 
 * @param {string} sourceNode - Starting node ID
 * @param {string} targetNode - Destination node ID (optional, for early termination)
 * @param {Object} nodes - Graph nodes: { nodeId: { lat, lon }, ... }
 * @param {Object} adjacencyList - Graph edges: { nodeId: [{ to, weight }, ...], ... }
 * @returns {Object} - { path: [nodeIds], distance: number, nodesExplored: number }
 * 
 * ALGORITHM STEPS:
 * 1. Initialize distances to infinity, source distance to 0
 * 2. Add source to priority queue
 * 3. While queue not empty:
 *    a. Extract node with minimum distance
 *    b. If target reached, reconstruct and return path
 *    c. For each neighbor:
 *       - Calculate new distance through current node
 *       - If shorter than known distance, update and add to queue
 * 4. Reconstruct path using parent pointers
 */
function dijkstra(sourceNode, targetNode, nodes, adjacencyList) {
    // =========================================================================
    // INITIALIZATION
    // =========================================================================

    // Distance map: shortest known distance from source to each node
    const distance = {};

    // Parent map: predecessor of each node in shortest path tree
    const parent = {};

    // Visited set: nodes whose shortest distance is finalized
    const visited = new Set();

    // Priority queue for efficient minimum distance extraction
    const pq = new MinHeap();

    // Counter for nodes explored (useful for comparing with A*)
    let nodesExplored = 0;

    // Initialize all distances to infinity
    for (const nodeId in nodes) {
        distance[nodeId] = Infinity;
        parent[nodeId] = null;
    }

    // Source node has distance 0 from itself
    distance[sourceNode] = 0;
    pq.insert(sourceNode, 0);

    console.log(`Dijkstra: Starting from ${sourceNode}, target: ${targetNode || 'ALL'}`);

    // =========================================================================
    // MAIN LOOP - Process nodes in order of increasing distance
    // =========================================================================

    while (!pq.isEmpty()) {
        // Extract node with minimum distance - GREEDY CHOICE
        const { nodeId: current, distance: currentDist } = pq.extractMin();

        // Skip if already visited (may have stale entry in queue)
        // This happens because we don't implement decrease-key
        if (visited.has(current)) continue;

        // Mark as visited - distance is now FINALIZED
        visited.add(current);
        nodesExplored++;

        // EARLY TERMINATION: If target reached, we found the shortest path
        // This optimization is valid because of the greedy property
        if (targetNode && current === targetNode) {
            console.log(`Dijkstra: Target reached after exploring ${nodesExplored} nodes`);
            break;
        }

        // Skip if no outgoing edges
        if (!adjacencyList[current]) continue;

        // =====================================================================
        // RELAXATION - Check all neighbors
        // =====================================================================

        for (const edge of adjacencyList[current]) {
            const neighbor = edge.to;
            const weight = edge.weight;

            // Skip if already visited
            if (visited.has(neighbor)) continue;

            // Calculate new distance through current node
            const newDistance = distance[current] + weight;

            /**
             * RELAXATION STEP:
             * If we found a shorter path to neighbor through current node,
             * update the distance and parent
             * 
             * This is the key insight: we keep improving our estimates
             * until we find the true shortest path
             */
            if (newDistance < distance[neighbor]) {
                distance[neighbor] = newDistance;
                parent[neighbor] = current;
                pq.insert(neighbor, newDistance);
                // Note: We add duplicate entries instead of decrease-key
                // Works correctly because we skip visited nodes
            }
        }
    }

    // =========================================================================
    // PATH RECONSTRUCTION
    // =========================================================================

    // If target unreachable, return null
    if (targetNode && distance[targetNode] === Infinity) {
        console.log(`Dijkstra: No path exists from ${sourceNode} to ${targetNode}`);
        return {
            path: null,
            distance: Infinity,
            nodesExplored
        };
    }

    // Reconstruct path by following parent pointers from target to source
    const path = [];
    let current = targetNode;

    while (current !== null) {
        path.unshift(current);  // Add to beginning of path
        current = parent[current];
    }

    console.log(`Dijkstra: Found path with ${path.length} nodes, distance: ${distance[targetNode].toFixed(2)}m`);

    return {
        path,
        distance: distance[targetNode],
        nodesExplored
    };
}

/**
 * Find shortest path to nearest hospital
 * Uses Dijkstra to find paths to all hospitals and selects the nearest one
 * 
 * OPTIMIZATION NOTE (VIVA):
 * For finding the nearest among multiple targets, we could use:
 * 1. Run Dijkstra until any hospital is reached (what we do)
 * 2. Multi-source Dijkstra from all hospitals (reverse the problem)
 * 
 * @param {string} sourceNode - User's nearest node
 * @param {Array} hospitalNodes - Array of hospital node IDs
 * @param {Object} nodes - Graph nodes
 * @param {Object} adjacencyList - Graph edges
 * @returns {Object} - Best path to nearest hospital
 */
function dijkstraToNearestHospital(sourceNode, hospitalNodes, nodes, adjacencyList) {
    // Convert hospital list to Set for O(1) lookup
    const hospitalSet = new Set(hospitalNodes);

    // Initialize Dijkstra data structures
    const distance = {};
    const parent = {};
    const visited = new Set();
    const pq = new MinHeap();
    let nodesExplored = 0;

    for (const nodeId in nodes) {
        distance[nodeId] = Infinity;
        parent[nodeId] = null;
    }

    distance[sourceNode] = 0;
    pq.insert(sourceNode, 0);

    let foundHospital = null;

    // Run Dijkstra until we reach ANY hospital
    while (!pq.isEmpty()) {
        const { nodeId: current } = pq.extractMin();

        if (visited.has(current)) continue;
        visited.add(current);
        nodesExplored++;

        // Check if we reached a hospital
        if (hospitalSet.has(current)) {
            foundHospital = current;
            break;  // First hospital reached is the nearest!
        }

        if (!adjacencyList[current]) continue;

        for (const edge of adjacencyList[current]) {
            const neighbor = edge.to;
            if (visited.has(neighbor)) continue;

            const newDistance = distance[current] + edge.weight;
            if (newDistance < distance[neighbor]) {
                distance[neighbor] = newDistance;
                parent[neighbor] = current;
                pq.insert(neighbor, newDistance);
            }
        }
    }

    if (!foundHospital) {
        return {
            path: null,
            distance: Infinity,
            hospital: null,
            nodesExplored
        };
    }

    // Reconstruct path
    const path = [];
    let current = foundHospital;
    while (current !== null) {
        path.unshift(current);
        current = parent[current];
    }

    return {
        path,
        distance: distance[foundHospital],
        hospital: foundHospital,
        nodesExplored
    };
}

module.exports = {
    dijkstra,
    dijkstraToNearestHospital,
    MinHeap
};
