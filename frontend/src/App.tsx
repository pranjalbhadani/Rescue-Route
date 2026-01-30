import { useState, useEffect } from 'react';
import { MapView } from './components/MapView';
import { LocationForm } from './components/LocationForm';
import { fetchAllRoutes, fetchGraphStats, Coordinates, RouteApiError, AllRoutesFormattedResponse } from './services/routeApi';

// UI enhancement only - No functional changes

function App() {
  const [userLocation, setUserLocation] = useState<Coordinates | undefined>();
  const [selectedLocation, setSelectedLocation] = useState<Coordinates | undefined>();
  const [hospitalLocation, setHospitalLocation] = useState<Coordinates | undefined>();
  const [route, setRoute] = useState<Coordinates[] | undefined>();
  const [routeInfo, setRouteInfo] = useState<AllRoutesFormattedResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [graphStats, setGraphStats] = useState<{ totalNodes: number; totalEdges: number; hospitals: number } | null>(null);
  const [selectionMode, setSelectionMode] = useState(false);

  // Fetch graph stats on mount - No functional changes
  useEffect(() => {
    fetchGraphStats()
      .then(setGraphStats)
      .catch(console.error);
  }, []);

  // No functional changes below
  const handleLocationSelect = (coordinates: Coordinates) => {
    setSelectedLocation(coordinates);
    setError(null);
  };

  const handleLocationSubmit = async (coordinates: Coordinates) => {
    setIsLoading(true);
    setError(null);
    setUserLocation(coordinates);
    setSelectionMode(false);

    try {
      const response = await fetchAllRoutes(coordinates);

      if (response.route && response.route.length > 0) {
        setRoute(response.route);
        setRouteInfo(response);

        if (response.hospital) {
          setHospitalLocation(response.hospital);
        }
      } else {
        setError('No route data received from the server');
      }
    } catch (err) {
      if (err instanceof RouteApiError) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred');
      }
      setRoute(undefined);
      setHospitalLocation(undefined);
      setRouteInfo(null);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleSelectionMode = () => {
    setSelectionMode(!selectionMode);
  };

  // Helper to get algorithm icon
  const getAlgorithmIcon = (algoKey: string) => {
    switch (algoKey) {
      case 'dijkstra': return '◆';
      case 'astar': return '★';
      case 'bcoAstar': return '⬡';
      default: return '●';
    }
  };

  const getAlgorithmClass = (algoKey: string) => {
    switch (algoKey) {
      case 'dijkstra': return 'dijkstra';
      case 'astar': return 'astar';
      case 'bcoAstar': return 'bco';
      default: return '';
    }
  };

  return (
    <div className="dashboard">
      {/* Dashboard Header */}
      <header className="dashboard-header">
        <div className="dashboard-header-title">
          <div className="dashboard-logo">🚑</div>
          <div>
            <h1>Rescue Route</h1>
            <div className="dashboard-header-subtitle">Emergency Dispatch Dashboard</div>
          </div>
        </div>

        <div className="system-status">
          {graphStats && (
            <div className="graph-stats">
              <span>📊 {graphStats.totalNodes.toLocaleString()} nodes</span>
              <span>🔗 {graphStats.totalEdges.toLocaleString()} edges</span>
              <span>🏥 {graphStats.hospitals} hospitals</span>
            </div>
          )}
          <div className="status-indicator">
            <div className="status-dot"></div>
            <span>Routing Engine: Active</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="dashboard-main">
        {/* Left Control Panel */}
        <aside className="control-panel">
          <div className="control-panel-content">
            {/* Location Input Card */}
            <LocationForm
              onLocationSubmit={handleLocationSubmit}
              onLocationSelect={handleLocationSelect}
              selectedLocation={selectedLocation}
              isLoading={isLoading}
              selectionMode={selectionMode}
              onToggleSelectionMode={toggleSelectionMode}
            />

            {/* Error Display */}
            {error && (
              <div className="error-message">
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {/* Hospital Assignment Card */}
            {routeInfo && routeInfo.hospitalName && (
              <div className="card hospital-section">
                <div className="card-header">
                  <h3>🏥 Hospital Assignment</h3>
                </div>
                <div className="card-body">
                  <div className="hospital-info">
                    <div className="hospital-icon">H</div>
                    <div className="hospital-details">
                      <h4 className="hospital-name">{routeInfo.hospitalName}</h4>
                      <div className="hospital-meta">
                        <span className="hospital-meta-item">
                          Distance: <strong>{routeInfo.distanceKm} km</strong>
                        </span>
                        <span className="hospital-meta-item">
                          Waypoints: <strong>{route?.length || 0}</strong>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Routing Engine Summary Card */}
            {routeInfo && (
              <div className="card">
                <div className="card-header">
                  <h3>⚡ Routing Engine Summary</h3>
                </div>
                <div className="card-body">
                  <div className="routing-summary">
                    <div className="routing-stat full-width">
                      <div className="routing-stat-label">Selected Algorithm</div>
                      <div className="best-algorithm-badge">
                        <span className={`algorithm-icon ${getAlgorithmClass(routeInfo.bestAlgorithm || '')}`}>
                          {getAlgorithmIcon(routeInfo.bestAlgorithm || '')}
                        </span>
                        {routeInfo.bestAlgorithmName}
                      </div>
                    </div>
                    <div className="routing-stat">
                      <div className="routing-stat-label">Total Distance</div>
                      <div className="routing-stat-value highlight">{routeInfo.distanceKm} km</div>
                    </div>
                    <div className="routing-stat">
                      <div className="routing-stat-label">Compute Time</div>
                      <div className="routing-stat-value">{routeInfo.totalComputeTimeMs} ms</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Algorithm Comparison Table Card */}
            {routeInfo && routeInfo.comparison && (
              <div className="card">
                <div className="card-header">
                  <h3>📊 Algorithm Comparison</h3>
                </div>
                <div className="card-body" style={{ padding: 0 }}>
                  <table className="algorithm-table">
                    <thead>
                      <tr>
                        <th>Algorithm</th>
                        <th>Distance</th>
                        <th>Nodes</th>
                        <th>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(routeInfo.comparison).map(([key, algo]) => (
                        <tr key={key} className={algo.isBest ? 'selected' : ''}>
                          <td>
                            <div className="algorithm-name">
                              <span className={`algorithm-icon ${getAlgorithmClass(key)}`}>
                                {getAlgorithmIcon(key)}
                              </span>
                              <span>{key === 'dijkstra' ? 'Dijkstra' : key === 'astar' ? 'A*' : 'BCO + A*'}</span>
                              {algo.isBest && <span className="selected-badge">Best</span>}
                            </div>
                            {algo.efficiencyVsDijkstra && key !== 'dijkstra' && (
                              <div className={parseFloat(algo.efficiencyVsDijkstra) > 0 ? 'efficiency-positive' : 'efficiency-negative'}>
                                {parseFloat(algo.efficiencyVsDijkstra) > 0 ? '↓ ' : '↑ '}
                                {algo.efficiencyVsDijkstra} nodes vs Dijkstra
                              </div>
                            )}
                          </td>
                          <td>
                            <span className="metric-value">
                              {algo.distanceKm ? `${algo.distanceKm} km` : '—'}
                            </span>
                          </td>
                          <td>
                            <span className="metric-value">
                              {algo.nodesExplored.toLocaleString()}
                            </span>
                          </td>
                          <td>
                            <span className="metric-value">
                              {algo.computeTimeMs} ms
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Right Map Panel */}
        <section className="map-container">
          {isLoading && (
            <div className="loading-overlay">
              <div className="loading-spinner"></div>
            </div>
          )}
          <MapView
            userLocation={userLocation}
            hospitalLocation={hospitalLocation}
            hospitalName={routeInfo?.hospitalName}
            route={route}
            onLocationSelect={handleLocationSelect}
            selectionMode={selectionMode}
          />
        </section>
      </main>

      {/* Dashboard Footer */}
      <footer className="dashboard-footer">
        <div className="footer-left">
          <span>Rescue Route v2.0</span>
          <span className="footer-divider">|</span>
          <span>Powered by Dijkstra, A*, & Bee Colony Optimization</span>
        </div>
        <div>
          <span>Graph Theory Project • Emergency Dispatch System</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
