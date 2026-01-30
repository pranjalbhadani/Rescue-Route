import { useState, useEffect, useRef } from 'react';
import { Coordinates } from '../services/routeApi';

// UI enhancement only - No functional changes

interface LocationFormProps {
  onLocationSubmit: (coordinates: Coordinates) => void;
  onLocationSelect: (coordinates: Coordinates) => void;
  selectedLocation?: Coordinates;
  isLoading: boolean;
  selectionMode: boolean;
  onToggleSelectionMode: () => void;
}

// Sample Delhi locations for quick testing - No changes
const SAMPLE_LOCATIONS = [
  { name: 'Connaught Place', lat: 28.6315, lon: 77.2167 },
  { name: 'India Gate', lat: 28.6129, lon: 77.2295 },
  { name: 'Karol Bagh', lat: 28.6514, lon: 77.1907 },
  { name: 'Saket', lat: 28.5244, lon: 77.2066 },
  { name: 'Rohini', lat: 28.7496, lon: 77.0653 },
];

interface SearchResult {
  id: string;
  place_name: string;
  center: [number, number];
}

export function LocationForm({
  onLocationSubmit,
  onLocationSelect,
  selectedLocation,
  isLoading,
  selectionMode,
  onToggleSelectionMode,
}: LocationFormProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchTimeout = useRef<NodeJS.Timeout | null>(null);

  // No functional changes in effects
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced search - No functional changes
  useEffect(() => {
    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }

    if (searchQuery.length < 3) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    searchTimeout.current = setTimeout(async () => {
      setIsSearching(true);
      setError(null);

      try {
        const token = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
        if (!token) {
          throw new Error('Mapbox token not configured');
        }

        const response = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
            searchQuery
          )}.json?access_token=${token}&country=in&bbox=76.8,28.4,77.6,28.9&limit=5`
        );

        if (!response.ok) {
          throw new Error('Search failed');
        }

        const data = await response.json();

        const results: SearchResult[] = data.features.map((feature: any) => ({
          id: feature.id,
          place_name: feature.place_name,
          center: feature.center,
        }));

        setSearchResults(results);
        setShowResults(results.length > 0);
      } catch (err) {
        console.error('Geocoding error:', err);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => {
      if (searchTimeout.current) {
        clearTimeout(searchTimeout.current);
      }
    };
  }, [searchQuery]);

  // No functional changes in handlers
  const handleSearchSelect = (result: SearchResult) => {
    const [lon, lat] = result.center;
    setSearchQuery(result.place_name);
    setShowResults(false);
    onLocationSelect({ lat, lon });
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    setIsDetecting(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        };
        setSearchQuery(`${coords.lat.toFixed(6)}, ${coords.lon.toFixed(6)}`);
        setIsDetecting(false);
        onLocationSelect(coords);
      },
      (error) => {
        setError(`Failed to detect location: ${error.message}`);
        setIsDetecting(false);
      }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedLocation) {
      setError('Please select a location first');
      return;
    }

    onLocationSubmit(selectedLocation);
  };

  const handleSampleLocation = (location: { name: string; lat: number; lon: number }) => {
    setSearchQuery(location.name);
    setError(null);
    onLocationSelect({ lat: location.lat, lon: location.lon });
  };

  return (
    <div className="card location-section">
      <div className="card-header">
        <h3>📍 Incident Location</h3>
      </div>
      <div className="card-body">
        <form onSubmit={handleSubmit}>
          {/* Search Input */}
          <div ref={searchRef} className="search-input-wrapper">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              className="search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => searchResults.length > 0 && setShowResults(true)}
              placeholder="Search location in Delhi NCR..."
              disabled={isLoading || isDetecting}
            />
            {isSearching && (
              <span className="search-spinner">
                <svg className="loading-spinner" style={{ width: 18, height: 18 }} viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" opacity="0.25" />
                  <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
                </svg>
              </span>
            )}

            {/* Search Results Dropdown */}
            {showResults && searchResults.length > 0 && (
              <div className="search-results">
                {searchResults.map((result) => (
                  <button
                    key={result.id}
                    type="button"
                    onClick={() => handleSearchSelect(result)}
                    className="search-result-item"
                  >
                    <span>📍</span>
                    <span>{result.place_name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Action Buttons Row */}
          <div className="action-buttons">
            <button
              type="button"
              onClick={onToggleSelectionMode}
              className={`btn btn-secondary btn-pin ${selectionMode ? 'active' : ''}`}
            >
              <span className={selectionMode ? 'animate-bounce' : ''}>👆</span>
              {selectionMode ? 'Selecting on Map...' : 'Drop Pin'}
            </button>
            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={isLoading || isDetecting}
              className="btn btn-success"
            >
              📡 {isDetecting ? '...' : 'GPS'}
            </button>
          </div>

          {/* Selected Location Display */}
          {selectedLocation && (
            <div className="selected-location">
              <div className="selected-location-label">Selected Coordinates</div>
              <div className="selected-location-coords">
                {selectedLocation.lat.toFixed(6)}, {selectedLocation.lon.toFixed(6)}
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="error-message" style={{ marginTop: 12 }}>
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading || isDetecting || !selectedLocation}
            className="btn btn-primary btn-full"
            style={{ marginTop: 12 }}
          >
            🚑 {isLoading ? 'Computing Route...' : 'Dispatch Route'}
          </button>
        </form>

        {/* Quick Locations */}
        <div className="quick-locations">
          <div className="quick-locations-label">Quick Test Locations</div>
          <div className="quick-location-chips">
            {SAMPLE_LOCATIONS.map((location) => (
              <button
                key={location.name}
                onClick={() => handleSampleLocation(location)}
                disabled={isLoading || isDetecting}
                className="quick-chip"
              >
                {location.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
