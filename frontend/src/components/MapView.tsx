import { useEffect, useRef, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Coordinates } from '../services/routeApi';

interface MapViewProps {
  userLocation?: Coordinates;
  hospitalLocation?: Coordinates;
  hospitalName?: string;
  route?: Coordinates[];
  onLocationSelect?: (coordinates: Coordinates) => void;
  selectionMode?: boolean;
}

// Delhi center coordinates as default
const DEFAULT_CENTER: [number, number] = [77.2090, 28.6139]; // [lon, lat]
const DEFAULT_ZOOM = 11;

export function MapView({
  userLocation,
  hospitalLocation,
  hospitalName,
  route,
  onLocationSelect,
  selectionMode = false
}: MapViewProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const userMarker = useRef<mapboxgl.Marker | null>(null);
  const hospitalMarker = useRef<mapboxgl.Marker | null>(null);
  const selectionMarker = useRef<mapboxgl.Marker | null>(null);
  const routeAdded = useRef<boolean>(false);

  // Handle map click for location selection
  const handleMapClick = useCallback((e: mapboxgl.MapMouseEvent) => {
    if (!selectionMode || !onLocationSelect) return;

    const { lng, lat } = e.lngLat;

    // Remove existing selection marker
    if (selectionMarker.current) {
      selectionMarker.current.remove();
    }

    // Create selection marker element
    const el = document.createElement('div');
    el.className = 'selection-marker';
    el.style.width = '32px';
    el.style.height = '32px';
    el.style.borderRadius = '50%';
    el.style.backgroundColor = '#8b5cf6';
    el.style.border = '4px solid white';
    el.style.boxShadow = '0 2px 8px rgba(139, 92, 246, 0.5)';
    el.style.cursor = 'pointer';
    el.style.transition = 'transform 0.2s';
    el.innerHTML = '<span style="display: flex; align-items: center; justify-content: center; height: 100%; color: white; font-size: 14px;">📍</span>';

    // Add bounce animation
    el.animate([
      { transform: 'translateY(-20px)' },
      { transform: 'translateY(0)' }
    ], {
      duration: 300,
      easing: 'ease-out'
    });

    selectionMarker.current = new mapboxgl.Marker(el)
      .setLngLat([lng, lat])
      .setPopup(
        new mapboxgl.Popup({ offset: 25 }).setHTML(
          `<div style="padding: 8px;">
            <strong style="color: #8b5cf6;">📍 Selected Location</strong>
            <div style="font-size: 12px; color: #666; margin-top: 4px;">
              ${lat.toFixed(6)}, ${lng.toFixed(6)}
            </div>
            <div style="font-size: 11px; color: #999; margin-top: 4px;">
              Click "Find Route" to calculate
            </div>
          </div>`
        )
      )
      .addTo(map.current!);

    // Open popup automatically
    selectionMarker.current.togglePopup();

    // Callback with coordinates
    onLocationSelect({ lat, lon: lng });
  }, [selectionMode, onLocationSelect]);

  // Initialize map
  useEffect(() => {
    const token = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;

    if (!token || token === 'YOUR_MAPBOX_ACCESS_TOKEN_HERE') {
      console.error('Mapbox access token is not set. Please set VITE_MAPBOX_ACCESS_TOKEN in your .env file.');
      return;
    }

    mapboxgl.accessToken = token;

    if (map.current) return;
    if (!mapContainer.current) return;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: userLocation ? [userLocation.lon, userLocation.lat] : DEFAULT_CENTER,
      zoom: userLocation ? 13 : DEFAULT_ZOOM,
    });

    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');
    map.current.addControl(new mapboxgl.ScaleControl(), 'bottom-right');

    // Add geolocate control
    map.current.addControl(
      new mapboxgl.GeolocateControl({
        positionOptions: {
          enableHighAccuracy: true
        },
        trackUserLocation: false,
        showUserHeading: false
      }),
      'top-right'
    );

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, []);

  // Add/remove click handler based on selection mode
  useEffect(() => {
    if (!map.current) return;

    // Remove existing handler if any
    map.current.off('click', handleMapClick);

    if (selectionMode) {
      map.current.on('click', handleMapClick);
      map.current.getCanvas().style.cursor = 'crosshair';
    } else {
      map.current.getCanvas().style.cursor = '';
    }

    return () => {
      if (map.current) {
        map.current.off('click', handleMapClick);
      }
    };
  }, [selectionMode, handleMapClick]);

  // Update user location marker
  useEffect(() => {
    if (!map.current || !userLocation) return;

    // Remove selection marker when user location is set
    if (selectionMarker.current) {
      selectionMarker.current.remove();
      selectionMarker.current = null;
    }

    if (userMarker.current) {
      userMarker.current.remove();
    }

    // Create custom marker element
    const el = document.createElement('div');
    el.className = 'user-marker';
    el.style.width = '28px';
    el.style.height = '28px';
    el.style.borderRadius = '50%';
    el.style.backgroundColor = '#3b82f6';
    el.style.border = '4px solid white';
    el.style.boxShadow = '0 2px 6px rgba(0,0,0,0.4)';
    el.style.cursor = 'pointer';

    // Add pulsing animation
    const pulse = document.createElement('div');
    pulse.style.position = 'absolute';
    pulse.style.width = '100%';
    pulse.style.height = '100%';
    pulse.style.borderRadius = '50%';
    pulse.style.backgroundColor = '#3b82f6';
    pulse.style.opacity = '0.4';
    pulse.style.animation = 'pulse 2s infinite';
    el.appendChild(pulse);

    userMarker.current = new mapboxgl.Marker(el)
      .setLngLat([userLocation.lon, userLocation.lat])
      .setPopup(
        new mapboxgl.Popup({ offset: 25 }).setHTML(
          `<div style="padding: 8px;">
            <strong style="color: #3b82f6;">📍 Your Location</strong>
            <div style="font-size: 12px; color: #666; margin-top: 4px;">
              ${userLocation.lat.toFixed(6)}, ${userLocation.lon.toFixed(6)}
            </div>
          </div>`
        )
      )
      .addTo(map.current);

    map.current.flyTo({
      center: [userLocation.lon, userLocation.lat],
      zoom: 13,
      duration: 1500,
    });
  }, [userLocation]);

  // Update hospital location marker
  useEffect(() => {
    if (!map.current || !hospitalLocation) return;

    if (hospitalMarker.current) {
      hospitalMarker.current.remove();
    }

    // Create hospital marker element
    const el = document.createElement('div');
    el.className = 'hospital-marker';
    el.style.width = '36px';
    el.style.height = '36px';
    el.style.borderRadius = '50%';
    el.style.backgroundColor = '#ef4444';
    el.style.border = '4px solid white';
    el.style.boxShadow = '0 2px 8px rgba(239, 68, 68, 0.5)';
    el.style.display = 'flex';
    el.style.alignItems = 'center';
    el.style.justifyContent = 'center';
    el.style.cursor = 'pointer';
    el.innerHTML = '<span style="color: white; font-size: 18px; font-weight: bold;">H</span>';

    hospitalMarker.current = new mapboxgl.Marker(el)
      .setLngLat([hospitalLocation.lon, hospitalLocation.lat])
      .setPopup(
        new mapboxgl.Popup({ offset: 25 }).setHTML(
          `<div style="padding: 8px;">
            <strong style="color: #ef4444;">🏥 ${hospitalName || 'Hospital'}</strong>
            <div style="font-size: 12px; color: #666; margin-top: 4px;">
              ${hospitalLocation.lat.toFixed(6)}, ${hospitalLocation.lon.toFixed(6)}
            </div>
          </div>`
        )
      )
      .addTo(map.current);
  }, [hospitalLocation, hospitalName]);

  // Update route
  useEffect(() => {
    if (!map.current || !route || route.length === 0) return;

    const addRouteToMap = () => {
      if (!map.current || !route) return;

      // Remove existing route if any
      if (map.current.getSource('route')) {
        map.current.removeLayer('route-outline');
        map.current.removeLayer('route');
        map.current.removeSource('route');
      }

      const geojson: GeoJSON.Feature<GeoJSON.LineString> = {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: route.map((coord) => [coord.lon, coord.lat]),
        },
      };

      map.current.addSource('route', {
        type: 'geojson',
        data: geojson,
      });

      // Add outline layer (for better visibility)
      map.current.addLayer({
        id: 'route-outline',
        type: 'line',
        source: 'route',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#1e40af',
          'line-width': 8,
          'line-opacity': 0.6,
        },
      });

      // Add main route layer
      map.current.addLayer({
        id: 'route',
        type: 'line',
        source: 'route',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#3b82f6',
          'line-width': 5,
          'line-opacity': 0.9,
        },
      });

      // Fit bounds to show entire route
      const bounds = new mapboxgl.LngLatBounds();
      route.forEach((coord) => {
        bounds.extend([coord.lon, coord.lat]);
      });

      map.current.fitBounds(bounds, {
        padding: 60,
        duration: 1500,
      });

      routeAdded.current = true;
    };

    // If map is already loaded, add route immediately
    if (map.current.isStyleLoaded()) {
      addRouteToMap();
    } else {
      // Otherwise wait for load event
      map.current.once('load', addRouteToMap);
    }
  }, [route]);

  const token = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
  const isTokenValid = token && token !== 'YOUR_MAPBOX_ACCESS_TOKEN_HERE';

  return (
    <div className="relative w-full h-full">
      {/* Add pulse animation CSS */}
      <style>{`
        @keyframes pulse {
          0% {
            transform: scale(1);
            opacity: 0.4;
          }
          50% {
            transform: scale(1.5);
            opacity: 0;
          }
          100% {
            transform: scale(1);
            opacity: 0;
          }
        }
      `}</style>

      <div ref={mapContainer} className="w-full h-full rounded-lg shadow-lg" />

      {/* Selection mode indicator */}
      {selectionMode && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-purple-600 text-white px-4 py-2 rounded-full shadow-lg text-sm font-medium flex items-center gap-2 z-10">
          <span className="animate-pulse">👆</span>
          Click on the map to select your location
        </div>
      )}

      {/* Token warning overlay */}
      {!isTokenValid && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900 bg-opacity-75 rounded-lg">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md text-center">
            <h3 className="text-lg font-bold text-red-600 mb-2">🔑 Mapbox Token Required</h3>
            <p className="text-gray-700 mb-4">
              Please add your Mapbox access token to the <code className="bg-gray-100 px-1 rounded">.env</code> file:
            </p>
            <code className="block bg-gray-100 p-3 rounded text-sm text-left">
              VITE_MAPBOX_ACCESS_TOKEN=pk.your_token_here
            </code>
            <p className="text-gray-500 text-sm mt-4">
              Get your token at{' '}
              <a
                href="https://account.mapbox.com/access-tokens/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 underline"
              >
                mapbox.com
              </a>
            </p>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-white bg-opacity-90 rounded-lg shadow-md p-3">
        <div className="text-xs font-semibold text-gray-600 mb-2">Legend</div>
        <div className="flex items-center gap-2 text-sm mb-1">
          <div className="w-3 h-3 rounded-full bg-blue-500"></div>
          <span>Your Location</span>
        </div>
        <div className="flex items-center gap-2 text-sm mb-1">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
          <span>Hospital</span>
        </div>
        <div className="flex items-center gap-2 text-sm mb-1">
          <div className="w-3 h-3 rounded-full bg-purple-500"></div>
          <span>Selected</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <div className="w-6 h-1 bg-blue-500 rounded"></div>
          <span>Route</span>
        </div>
      </div>
    </div>
  );
}
