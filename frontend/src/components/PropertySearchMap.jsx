import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L, { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from '../utils/leafletSetup';

const formatCompactRent = (rent) => {
  const num = Number(rent);
  if (!Number.isFinite(num)) return '₹—';
  if (num >= 1000) {
    const k = (num / 1000).toFixed(num % 1000 === 0 ? 0 : 1);
    return `₹${k}k`;
  }
  return `₹${num}`;
};

const createRentPillIcon = (rent, isSelected) =>
  L.divIcon({
    className: 'pg-map-pin-wrapper',
    html: `<span class="pg-map-pin ${isSelected ? 'pg-map-pin--selected' : ''}">${formatCompactRent(
      rent
    )}</span>`,
    iconSize: [58, 28],
    iconAnchor: [29, 14],
    popupAnchor: [0, -14],
  });

function FitResultsBounds({ coordinatesKey, positions }) {
  const map = useMap();

  useEffect(() => {
    if (positions.length === 0) {
      map.setView(DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM);
      return;
    }

    if (positions.length === 1) {
      map.setView(positions[0], 14, { animate: true });
      return;
    }

    const bounds = L.latLngBounds(positions);
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15, animate: true });
  }, [coordinatesKey, map]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}

function SelectedMarkerFocus({ selectedId, markerRefs, mappableItems }) {
  const map = useMap();

  useEffect(() => {
    if (!selectedId) return;
    const item = mappableItems.find((entry) => entry.property.id === selectedId);
    if (!item) return;

    map.panTo(item.position, { animate: true });
    const marker = markerRefs.current[selectedId];
    if (marker) {
      marker.openPopup();
    }
  }, [selectedId, mappableItems, map, markerRefs]);

  return null;
}

export function PropertySearchMap({
  properties,
  selectedPropertyId = '',
  onSelectProperty,
}) {
  const markerRefs = useRef({});

  // Compute mappable coordinates; apply a tiny deterministic spiral offset if multiple PGs share exact coordinates
  const mappableItems = useMemo(() => {
    const seenCounts = new Map();

    return properties
      .filter(
        (p) =>
          typeof p.latitude === 'number' &&
          Number.isFinite(p.latitude) &&
          typeof p.longitude === 'number' &&
          Number.isFinite(p.longitude)
      )
      .map((property) => {
        const key = `${property.latitude.toFixed(5)},${property.longitude.toFixed(5)}`;
        const count = seenCounts.get(key) || 0;
        seenCounts.set(key, count + 1);

        let lat = property.latitude;
        let lng = property.longitude;
        if (count > 0) {
          const angle = count * 1.25;
          const radius = 0.00025 * Math.ceil(count / 2);
          lat += radius * Math.cos(angle);
          lng += radius * Math.sin(angle);
        }

        return {
          property,
          position: [lat, lng],
        };
      });
  }, [properties]);

  const positions = useMemo(
    () => mappableItems.map((item) => item.position),
    [mappableItems]
  );

  const coordinatesKey = useMemo(
    () => mappableItems.map((item) => `${item.property.id}:${item.position.join(',')}`).join('|'),
    [mappableItems]
  );

  const unmappedCount = properties.length - mappableItems.length;

  return (
    <div className="search-map-panel">
      <div className="search-map-status">
        {mappableItems.length > 0 ? (
          <span>
            Showing <strong>{mappableItems.length}</strong> of{' '}
            <strong>{properties.length}</strong> PGs on map
            {unmappedCount > 0 && ` (${unmappedCount} without map coordinates)`}
          </span>
        ) : (
          <span>
            {properties.length > 0
              ? 'None of the matching listings in this page have map coordinates yet.'
              : 'No matching PG listings to display on map.'}
          </span>
        )}
      </div>

      <div className="leaflet-search-frame">
        <MapContainer
          center={DEFAULT_MAP_CENTER}
          zoom={DEFAULT_MAP_ZOOM}
          scrollWheelZoom
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitResultsBounds coordinatesKey={coordinatesKey} positions={positions} />
          <SelectedMarkerFocus
            selectedId={selectedPropertyId}
            markerRefs={markerRefs}
            mappableItems={mappableItems}
          />

          {mappableItems.map(({ property, position }) => {
            const isSelected = property.id === selectedPropertyId;
            const thumb = property.images?.[0]?.url || '';

            return (
              <Marker
                key={property.id}
                position={position}
                icon={createRentPillIcon(property.monthlyRent, isSelected)}
                ref={(el) => {
                  if (el) markerRefs.current[property.id] = el;
                  else delete markerRefs.current[property.id];
                }}
                eventHandlers={{
                  click: () => {
                    onSelectProperty?.(property.id);
                  },
                }}
              >
                <Popup maxWidth={250} minWidth={210}>
                  <div className="map-popup-card">
                    {thumb && (
                      <img
                        src={thumb}
                        alt={property.name}
                        className="map-popup-thumb"
                      />
                    )}
                    <strong className="map-popup-title">{property.name}</strong>
                    <div className="map-popup-loc">
                      {property.locality}, {property.city}
                    </div>
                    <div className="map-popup-rent">
                      ₹{Number(property.monthlyRent).toLocaleString('en-IN')}/month
                    </div>
                    <Link to={`/pg/${property.id}`} className="map-popup-link">
                      View PG Details →
                    </Link>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}
