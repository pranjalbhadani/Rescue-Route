/**
 * =============================================================================
 * ROUTE API SERVICE
 * =============================================================================
 * 
 * This service handles communication with the Smart Ambulance Routing Backend.
 * It transforms the backend's response format to what the frontend components expect.
 */

// Coordinate pair used throughout the frontend
export interface Coordinates {
  lat: number;
  lon: number;
}

// Hospital information from backend
export interface Hospital {
  name: string;
  nodeId: string;
  location: [number, number]; // [lon, lat]
}

// Full response from the backend /route endpoint
export interface BackendRouteResponse {
  success: boolean;
  distance: number;
  distanceKm: string;
  route: [number, number][]; // Array of [lon, lat] pairs
  routeGeoJSON: {
    type: string;
    properties: object;
    geometry: {
      type: string;
      coordinates: [number, number][];
    };
  };
  hospital: Hospital;
  algorithm: 'dijkstra' | 'astar';
  nodesExplored: number;
  computeTimeMs: number;
  userLocation: {
    original: [number, number];
    snappedTo: [number, number];
    snapDistance: number;
  };
  error?: string;
}

// Simplified response format for frontend components
export interface RouteResponse {
  route: Coordinates[];
  hospital?: Coordinates;
  hospitalName?: string;
  distance?: number;
  distanceKm?: string;
  algorithm?: string;
  nodesExplored?: number;
  computeTimeMs?: number;
}

// Custom error class for API errors
export class RouteApiError extends Error {
  constructor(message: string, public statusCode?: number) {
    super(message);
    this.name = 'RouteApiError';
  }
}

/**
 * Fetch route from backend API
 * 
 * @param coordinates - User's location (lat, lon)
 * @param algorithm - Routing algorithm to use ('dijkstra' or 'astar')
 * @returns RouteResponse with the computed route
 */
export async function fetchRoute(
  coordinates: Coordinates,
  algorithm: 'dijkstra' | 'astar' = 'dijkstra'
): Promise<RouteResponse> {
  const apiUrl = import.meta.env.VITE_BACKEND_API_URL;

  if (!apiUrl) {
    throw new RouteApiError(
      'Backend API URL is not configured. Please set VITE_BACKEND_API_URL in your .env file.'
    );
  }

  try {
    const response = await fetch(`${apiUrl}/route`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        lat: coordinates.lat,
        lon: coordinates.lon,
        algorithm: algorithm,
      }),
    });

    const data: BackendRouteResponse = await response.json();

    if (!response.ok || !data.success) {
      throw new RouteApiError(
        data.error || `Failed to fetch route: ${response.statusText}`,
        response.status
      );
    }

    // Transform backend response to frontend format
    // Backend returns [lon, lat] pairs, we need to convert to {lat, lon} objects
    const routeCoordinates: Coordinates[] = data.route.map(([lon, lat]) => ({
      lat,
      lon,
    }));

    // Extract hospital coordinates
    const hospitalCoords: Coordinates | undefined = data.hospital?.location
      ? {
        lat: data.hospital.location[1],
        lon: data.hospital.location[0],
      }
      : undefined;

    return {
      route: routeCoordinates,
      hospital: hospitalCoords,
      hospitalName: data.hospital?.name,
      distance: data.distance,
      distanceKm: data.distanceKm,
      algorithm: data.algorithm,
      nodesExplored: data.nodesExplored,
      computeTimeMs: data.computeTimeMs,
    };
  } catch (error) {
    if (error instanceof RouteApiError) {
      throw error;
    }

    // Handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new RouteApiError(
        'Cannot connect to backend server. Make sure the server is running at ' + apiUrl
      );
    }

    throw new RouteApiError(
      `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Fetch list of all hospitals from backend
 */
export async function fetchHospitals(): Promise<Hospital[]> {
  const apiUrl = import.meta.env.VITE_BACKEND_API_URL;

  if (!apiUrl) {
    throw new RouteApiError('Backend API URL is not configured.');
  }

  try {
    const response = await fetch(`${apiUrl}/hospitals`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new RouteApiError(data.error || 'Failed to fetch hospitals');
    }

    return data.hospitals;
  } catch (error) {
    if (error instanceof RouteApiError) {
      throw error;
    }
    throw new RouteApiError(
      `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Fetch graph statistics from backend
 */
export async function fetchGraphStats(): Promise<{
  totalNodes: number;
  totalEdges: number;
  hospitals: number;
}> {
  const apiUrl = import.meta.env.VITE_BACKEND_API_URL;

  if (!apiUrl) {
    throw new RouteApiError('Backend API URL is not configured.');
  }

  try {
    const response = await fetch(`${apiUrl}/graph/stats`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new RouteApiError(data.error || 'Failed to fetch graph stats');
    }

    return data.stats;
  } catch (error) {
    if (error instanceof RouteApiError) {
      throw error;
    }
    throw new RouteApiError(
      `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Compare Dijkstra vs A* for a specific route
 */
export async function compareAlgorithms(
  coordinates: Coordinates,
  hospitalIndex: number = 0
): Promise<{
  dijkstra: { distance: number; nodesExplored: number; timeMs: number };
  astar: { distance: number; nodesExplored: number; timeMs: number };
  nodeReduction: string;
}> {
  const apiUrl = import.meta.env.VITE_BACKEND_API_URL;

  if (!apiUrl) {
    throw new RouteApiError('Backend API URL is not configured.');
  }

  try {
    const response = await fetch(`${apiUrl}/route/compare`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        lat: coordinates.lat,
        lon: coordinates.lon,
        targetHospitalIndex: hospitalIndex,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new RouteApiError(data.error || 'Failed to compare algorithms');
    }

    return data.comparison;
  } catch (error) {
    if (error instanceof RouteApiError) {
      throw error;
    }
    throw new RouteApiError(
      `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

// Algorithm comparison data
export interface AlgorithmResult {
  name: string;
  distance: number | null;
  distanceKm: string | null;
  nodesExplored: number;
  computeTimeMs: number;
  isBest: boolean;
  route: [number, number][] | null;
  efficiencyVsDijkstra?: string;
}

// Full response from the backend /route/all endpoint
export interface AllRoutesResponse {
  success: boolean;
  bestAlgorithm: string;
  bestAlgorithmName: string;
  distance: number;
  distanceKm: string;
  route: [number, number][];
  routeGeoJSON: {
    type: string;
    properties: object;
    geometry: {
      type: string;
      coordinates: [number, number][];
    };
  };
  hospital: Hospital;
  comparison: {
    dijkstra: AlgorithmResult;
    astar: AlgorithmResult;
    bcoAstar: AlgorithmResult;
  };
  totalComputeTimeMs: number;
  userLocation: {
    original: [number, number];
    snappedTo: [number, number];
    snapDistance: number;
  };
  error?: string;
}

// Simplified response for frontend with comparison data
export interface AllRoutesFormattedResponse {
  route: Coordinates[];
  hospital?: Coordinates;
  hospitalName?: string;
  distance?: number;
  distanceKm?: string;
  bestAlgorithm?: string;
  bestAlgorithmName?: string;
  totalComputeTimeMs?: number;
  comparison: {
    dijkstra: {
      name: string;
      distance: number | null;
      distanceKm: string | null;
      nodesExplored: number;
      computeTimeMs: number;
      isBest: boolean;
      route: Coordinates[] | null;
      efficiencyVsDijkstra?: string;
    };
    astar: {
      name: string;
      distance: number | null;
      distanceKm: string | null;
      nodesExplored: number;
      computeTimeMs: number;
      isBest: boolean;
      route: Coordinates[] | null;
      efficiencyVsDijkstra?: string;
    };
    bcoAstar: {
      name: string;
      distance: number | null;
      distanceKm: string | null;
      nodesExplored: number;
      computeTimeMs: number;
      isBest: boolean;
      route: Coordinates[] | null;
      efficiencyVsDijkstra?: string;
    };
  };
}

/**
 * Fetch routes from all algorithms and get comparison
 * 
 * @param coordinates - User's location (lat, lon)
 * @returns AllRoutesFormattedResponse with the best route and comparison data
 */
export async function fetchAllRoutes(
  coordinates: Coordinates
): Promise<AllRoutesFormattedResponse> {
  const apiUrl = import.meta.env.VITE_BACKEND_API_URL;

  if (!apiUrl) {
    throw new RouteApiError(
      'Backend API URL is not configured. Please set VITE_BACKEND_API_URL in your .env file.'
    );
  }

  try {
    const response = await fetch(`${apiUrl}/route/all`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        lat: coordinates.lat,
        lon: coordinates.lon,
      }),
    });

    const data: AllRoutesResponse = await response.json();

    if (!response.ok || !data.success) {
      throw new RouteApiError(
        data.error || `Failed to fetch routes: ${response.statusText}`,
        response.status
      );
    }

    // Transform backend response to frontend format
    const routeCoordinates: Coordinates[] = data.route.map(([lon, lat]) => ({
      lat,
      lon,
    }));

    const hospitalCoords: Coordinates | undefined = data.hospital?.location
      ? {
        lat: data.hospital.location[1],
        lon: data.hospital.location[0],
      }
      : undefined;

    // Transform comparison routes
    const transformRoute = (route: [number, number][] | null): Coordinates[] | null => {
      if (!route) return null;
      return route.map(([lon, lat]) => ({ lat, lon }));
    };

    return {
      route: routeCoordinates,
      hospital: hospitalCoords,
      hospitalName: data.hospital?.name,
      distance: data.distance,
      distanceKm: data.distanceKm,
      bestAlgorithm: data.bestAlgorithm,
      bestAlgorithmName: data.bestAlgorithmName,
      totalComputeTimeMs: data.totalComputeTimeMs,
      comparison: {
        dijkstra: {
          ...data.comparison.dijkstra,
          route: transformRoute(data.comparison.dijkstra.route),
        },
        astar: {
          ...data.comparison.astar,
          route: transformRoute(data.comparison.astar.route),
        },
        bcoAstar: {
          ...data.comparison.bcoAstar,
          route: transformRoute(data.comparison.bcoAstar.route),
        },
      },
    };
  } catch (error) {
    if (error instanceof RouteApiError) {
      throw error;
    }

    // Handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new RouteApiError(
        'Cannot connect to backend server. Make sure the server is running at ' + apiUrl
      );
    }

    throw new RouteApiError(
      `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}
