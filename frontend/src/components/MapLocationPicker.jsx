import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  SELECTED_MAP_ZOOM,
} from '../utils/leafletSetup';

function MapViewportController({ center, zoom }) {
  const map = useMap();

  useEffect(() => {
    if (center && Number.isFinite(center[0]) && Number.isFinite(center[1])) {
      map.setView(center, zoom, { animate: true });
    }
  }, [center, zoom, map]);

  return null;
}

function MapClickHandler({ onSelectCoordinates }) {
  useMapEvents({
    click(e) {
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      onSelectCoordinates(lat, lng);
    },
  });
  return null;
}

export function MapLocationPicker({
  latitude,
  longitude,
  defaultQuery = '',
  onChange,
}) {
  const [searchText, setSearchText] = useState(defaultQuery);
  const [searching, setSearching] = useState(false);
  const [geocodeError, setGeocodeError] = useState('');
  const [geocodeNote, setGeocodeNote] = useState('');
  const lastQueryTimeRef = useRef(0);

  const hasValidCoords =
    latitude !== '' &&
    longitude !== '' &&
    latitude !== null &&
    longitude !== null &&
    Number.isFinite(Number(latitude)) &&
    Number.isFinite(Number(longitude));

  const markerPosition = useMemo(
    () => (hasValidCoords ? [Number(latitude), Number(longitude)] : null),
    [hasValidCoords, latitude, longitude]
  );

  const mapCenter = markerPosition || DEFAULT_MAP_CENTER;
  const mapZoom = markerPosition ? SELECTED_MAP_ZOOM : DEFAULT_MAP_ZOOM;

  const handleGeocodeSearch = async () => {
    const query = searchText.trim();
    if (!query || searching) return;

    // Respect Nominatim usage policy: throttle repeated clicks to >= 1.1s
    const now = Date.now();
    if (now - lastQueryTimeRef.current < 1100) {
      setGeocodeError('Please wait a moment before searching again.');
      return;
    }
    lastQueryTimeRef.current = now;

    setGeocodeError('');
    setGeocodeNote('');
    setSearching(true);

    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
        query
      )}`;
      const response = await fetch(url, {
        headers: {
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Location search service is temporarily unavailable.');
      }

      const results = await response.json();
      if (!Array.isArray(results) || results.length === 0) {
        setGeocodeError(
          'Location could not be found. Try adding the city name or click directly on the map to pin your PG.'
        );
        return;
      }

      const match = results[0];
      const lat = Number(Number(match.lat).toFixed(6));
      const lng = Number(Number(match.lon).toFixed(6));
      onChange(lat, lng);
      setGeocodeNote(`Pinned near: ${match.display_name}. Drag marker or click map to fine-tune.`);
    } catch (err) {
      setGeocodeError(
        err?.message || 'Unable to search location right now. You can click directly on the map.'
      );
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="map-picker-wrapper">
      <div className="inline-add-row" style={{ marginBottom: '0.65rem' }}>
        <input
          type="text"
          className="form-input"
          placeholder="Search area or landmark on map (e.g., Madhapur, Hyderabad)"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleGeocodeSearch();
            }
          }}
        />
        <button
          type="button"
          className="btn btn-outline"
          disabled={searching || !searchText.trim()}
          onClick={handleGeocodeSearch}
        >
          {searching ? 'Finding...' : 'Find on Map'}
        </button>
        {hasValidCoords && (
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              onChange('', '');
              setGeocodeNote('');
              setGeocodeError('');
            }}
          >
            Clear Pin
          </button>
        )}
      </div>

      {geocodeError && <div className="alert alert-error">{geocodeError}</div>}
      {geocodeNote && <p className="field-hint" style={{ marginBottom: '0.6rem' }}>{geocodeNote}</p>}

      <div className="leaflet-picker-frame">
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          scrollWheelZoom
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapViewportController center={mapCenter} zoom={mapZoom} />
          <MapClickHandler onSelectCoordinates={(lat, lng) => onChange(lat, lng)} />
          {markerPosition && (
            <Marker
              position={markerPosition}
              draggable
              eventHandlers={{
                dragend: (e) => {
                  const pos = e.target.getLatLng();
                  onChange(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
                },
              }}
            />
          )}
        </MapContainer>
      </div>

      <div className="coords-status-bar">
        {hasValidCoords ? (
          <span>
            Selected coordinates: <strong>{Number(latitude).toFixed(6)}</strong>,{' '}
            <strong>{Number(longitude).toFixed(6)}</strong> (drag marker or click map to adjust)
          </span>
        ) : (
          <span>Click anywhere on the map or use &ldquo;Find on Map&rdquo; to set exact coordinates.</span>
        )}
      </div>
    </div>
  );
}
