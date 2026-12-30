import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicNavbar } from '../../components/PublicNavbar';
import { getRoomAvailabilityMeta } from '../../components/PropertyDetailsContent';
import { useCompare } from '../../context/CompareContext';
import { searchApi } from './search.api';
import { extractApiError } from '../../services/api';
import '../auth/auth.css';

const FOOD_LABELS = {
  included: 'Meals Included',
  optional: 'Optional Meal Plan',
  not_available: 'No Meals / Self-Cook',
};

const DIET_LABELS = {
  veg: 'Vegetarian Only',
  non_veg: 'Non-Vegetarian',
  both: 'Veg & Non-Veg',
  not_specified: 'Not provided',
};

const AVAILABILITY_LABEL_MAP = {
  available: { label: 'Available', cls: 'avail-badge--green' },
  limited: { label: 'Limited Availability', cls: 'avail-badge--amber' },
  fully_occupied: { label: 'Fully Occupied', cls: 'avail-badge--red' },
  not_provided: { label: 'Not provided', cls: 'avail-badge--neutral' },
};

export function ComparePGsPage() {
  const { compareIds, removeFromCompare, clearCompare, syncValidIds } = useCompare();

  const [properties, setProperties] = useState([]);
  const [removedUnavailableCount, setRemovedUnavailableCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const idsKey = compareIds.join(',');

  useEffect(() => {
    let active = true;

    if (compareIds.length === 0) {
      setProperties([]);
      setLoading(false);
      setError('');
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setError('');

    searchApi
      .getComparisonProperties(compareIds)
      .then((res) => {
        if (!active) return;
        const fetched = res?.data?.properties || [];
        const unavailable = res?.data?.unavailableIds || [];

        setProperties(fetched);
        if (unavailable.length > 0) {
          setRemovedUnavailableCount(unavailable.length);
          syncValidIds(fetched.map((p) => p.id));
        }
      })
      .catch((err) => {
        if (active) {
          setError(extractApiError(err, 'Unable to load comparison data right now.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [idsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Compute safe comparison highlights only when >= 2 properties have comparable differing values
  const highlights = useMemo(() => {
    if (properties.length < 2) {
      return {
        lowestRent: null,
        highestAvailableBeds: null,
        mostAmenitiesCount: null,
        commonAmenities: new Set(),
      };
    }

    const rents = properties
      .map((p) => p.monthlyRent)
      .filter((r) => typeof r === 'number' && Number.isFinite(r));
    const minRent = rents.length >= 2 ? Math.min(...rents) : null;
    const maxRent = rents.length >= 2 ? Math.max(...rents) : null;
    const lowestRent = minRent !== null && minRent !== maxRent ? minRent : null;

    const availCounts = properties
      .map((p) =>
        p.availabilitySummary?.hasAvailabilityData ? p.availabilitySummary.availableBeds : null
      )
      .filter((v) => v !== null);
    const maxAvail = availCounts.length >= 2 ? Math.max(...availCounts) : null;
    const minAvail = availCounts.length >= 2 ? Math.min(...availCounts) : null;
    const highestAvailableBeds =
      maxAvail !== null && maxAvail > 0 && maxAvail !== minAvail ? maxAvail : null;

    const amenityCounts = properties.map((p) => (p.amenities || []).length);
    const maxAmen = Math.max(...amenityCounts);
    const minAmen = Math.min(...amenityCounts);
    const mostAmenitiesCount = maxAmen > 0 && maxAmen !== minAmen ? maxAmen : null;

    // Common amenities shared across all compared properties
    const firstSet = new Set(properties[0].amenities || []);
    const commonAmenities = new Set(
      [...firstSet].filter((a) => properties.every((p) => (p.amenities || []).includes(a)))
    );

    return {
      lowestRent,
      highestAvailableBeds,
      mostAmenitiesCount,
      commonAmenities,
    };
  }, [properties]);

  return (
    <div className="search-page">
      <PublicNavbar />

      <main className="search-container" style={{ paddingTop: '2rem', paddingBottom: '3.5rem' }}>
        <div className="page-header-actions">
          <div>
            <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>Compare PG Accommodations</h1>
            <p className="field-hint" style={{ margin: 0 }}>
              Side-by-side comparison of rent, bed availability, amenities, food, rules, and location.
            </p>
          </div>

          <div className="header-action-group">
            <Link to="/search" className="btn btn-outline">
              ← Back to Search
            </Link>
            {properties.length > 0 && (
              <button type="button" className="btn btn-outline" onClick={clearCompare}>
                Clear Comparison
              </button>
            )}
          </div>
        </div>

        {removedUnavailableCount > 0 && (
          <div className="alert alert-info">
            {removedUnavailableCount} previously selected PG listing
            {removedUnavailableCount > 1 ? 's were' : ' was'} removed because{' '}
            {removedUnavailableCount > 1 ? 'they are' : 'it is'} no longer active.
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="panel-card">
            <p>Loading selected PG accommodations...</p>
          </div>
        ) : properties.length === 0 ? (
          <div className="panel-card empty-state-card">
            <h3>No PGs selected for comparison</h3>
            <p>
              Select up to 4 PG accommodations from Search Results or PG Details to compare rent,
              availability, facilities, and locations side by side.
            </p>
            <Link to="/search" className="btn btn-primary">
              Browse PGs to Compare
            </Link>
          </div>
        ) : (
          <div className="panel-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="compare-table-scroll">
              <table className="compare-table">
                <thead>
                  <tr>
                    <th className="compare-attr-col">Attribute</th>
                    {properties.map((property) => {
                      const thumb = property.images?.[0]?.url || '';
                      return (
                        <th key={property.id} className="compare-pg-col">
                          <div className="compare-pg-header">
                            <div className="compare-pg-thumb">
                              {thumb ? (
                                <img src={thumb} alt={property.name} />
                              ) : (
                                <span>No Photo</span>
                              )}
                            </div>
                            <strong className="compare-pg-name">{property.name}</strong>
                            <span className="field-hint" style={{ margin: 0 }}>
                              {property.locality}, {property.city}
                            </span>
                            <div className="compare-header-actions">
                              <Link to={`/pg/${property.id}`} className="btn btn-primary">
                                View Details
                              </Link>
                              <button
                                type="button"
                                className="btn btn-outline"
                                onClick={() => removeFromCompare(property.id)}
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>

                <tbody>
                  <tr className="compare-section-row">
                    <th colSpan={properties.length + 1}>Basic Information</th>
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Property Type</th>
                    {properties.map((p) => (
                      <td key={p.id} style={{ textTransform: 'uppercase', fontWeight: 600 }}>
                        {p.propertyType || 'Not provided'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Gender Preference</th>
                    {properties.map((p) => (
                      <td key={p.id} style={{ textTransform: 'capitalize' }}>
                        {p.genderPreference || 'Not provided'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-attr-col">City &amp; Locality</th>
                    {properties.map((p) => (
                      <td key={p.id}>
                        {p.locality}, {p.city}
                      </td>
                    ))}
                  </tr>

                  <tr className="compare-section-row">
                    <th colSpan={properties.length + 1}>Pricing</th>
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Monthly Rent</th>
                    {properties.map((p) => {
                      const isBest =
                        highlights.lowestRent !== null && p.monthlyRent === highlights.lowestRent;
                      return (
                        <td key={p.id} className={isBest ? 'compare-cell-highlight' : ''}>
                          <strong>₹{Number(p.monthlyRent).toLocaleString('en-IN')}/mo</strong>
                          {isBest && <span className="compare-best-tag">Lowest Rent</span>}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Security Deposit</th>
                    {properties.map((p) => (
                      <td key={p.id}>
                        {typeof p.securityDeposit === 'number'
                          ? `₹${Number(p.securityDeposit).toLocaleString('en-IN')}`
                          : 'Not provided'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Additional Charges</th>
                    {properties.map((p) => (
                      <td key={p.id}>{p.additionalCharges || 'Not provided'}</td>
                    ))}
                  </tr>

                  <tr className="compare-section-row">
                    <th colSpan={properties.length + 1}>Room Information &amp; Availability</th>
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Available Room Types</th>
                    {properties.map((p) => (
                      <td key={p.id} style={{ textTransform: 'capitalize' }}>
                        {p.roomTypes?.length > 0 ? p.roomTypes.join(', ') : 'Not provided'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Room-Specific Rent &amp; Beds</th>
                    {properties.map((p) => {
                      const rpMap = new Map((p.roomPricing || []).map((r) => [r.roomType, r]));
                      const types = p.roomTypes || [];
                      if (types.length === 0) return <td key={p.id}>Not provided</td>;

                      return (
                        <td key={p.id}>
                          <ul className="compare-mini-list">
                            {types.map((rt) => {
                              const meta = getRoomAvailabilityMeta(rpMap.get(rt), p.monthlyRent);
                              return (
                                <li key={rt}>
                                  <strong style={{ textTransform: 'capitalize' }}>{rt}:</strong>{' '}
                                  ₹{Number(meta.rent).toLocaleString('en-IN')}/mo ·{' '}
                                  {meta.hasAvailabilityData
                                    ? `${meta.availableBeds}/${meta.totalBeds} beds avail`
                                    : 'Availability not provided'}
                                </li>
                              );
                            })}
                          </ul>
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Total Beds</th>
                    {properties.map((p) => (
                      <td key={p.id}>
                        {p.availabilitySummary?.hasAvailabilityData
                          ? p.availabilitySummary.totalBeds
                          : 'Not provided'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Occupied Beds</th>
                    {properties.map((p) => (
                      <td key={p.id}>
                        {p.availabilitySummary?.hasAvailabilityData
                          ? p.availabilitySummary.occupiedBeds
                          : 'Not provided'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Available Beds</th>
                    {properties.map((p) => {
                      const avail = p.availabilitySummary?.hasAvailabilityData
                        ? p.availabilitySummary.availableBeds
                        : null;
                      const isBest =
                        highlights.highestAvailableBeds !== null &&
                        avail === highlights.highestAvailableBeds;

                      return (
                        <td key={p.id} className={isBest ? 'compare-cell-highlight' : ''}>
                          <strong>{avail !== null ? avail : 'Not provided'}</strong>
                          {isBest && <span className="compare-best-tag">Most Available</span>}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Availability Status</th>
                    {properties.map((p) => {
                      const key = p.availabilitySummary?.availabilityStatus || 'not_provided';
                      const info = AVAILABILITY_LABEL_MAP[key] || AVAILABILITY_LABEL_MAP.not_provided;
                      return (
                        <td key={p.id}>
                          <span className={`avail-badge ${info.cls}`}>{info.label}</span>
                        </td>
                      );
                    })}
                  </tr>

                  <tr className="compare-section-row">
                    <th colSpan={properties.length + 1}>Facilities, Food &amp; Rules</th>
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Amenities</th>
                    {properties.map((p) => {
                      const list = p.amenities || [];
                      const isMost =
                        highlights.mostAmenitiesCount !== null &&
                        list.length === highlights.mostAmenitiesCount;

                      return (
                        <td key={p.id} className={isMost ? 'compare-cell-highlight' : ''}>
                          {isMost && (
                            <div style={{ marginBottom: '0.35rem' }}>
                              <span className="compare-best-tag">Most Amenities ({list.length})</span>
                            </div>
                          )}
                          {list.length > 0 ? (
                            <div className="property-tags" style={{ marginBottom: 0 }}>
                              {list.map((amenity) => {
                                const isCommon = highlights.commonAmenities.has(amenity);
                                return (
                                  <span
                                    key={amenity}
                                    className={`amenity-pill ${
                                      isCommon ? 'amenity-pill--common' : 'amenity-pill--unique'
                                    }`}
                                    title={isCommon ? 'Included in all compared PGs' : 'Unique / not in all'}
                                  >
                                    {amenity}
                                  </span>
                                );
                              })}
                            </div>
                          ) : (
                            'Not provided'
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Food Availability</th>
                    {properties.map((p) => (
                      <td key={p.id}>
                        {FOOD_LABELS[p.foodAvailability] || p.foodAvailability || 'Not provided'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Meal Options</th>
                    {properties.map((p) => (
                      <td key={p.id}>
                        {p.foodDetails?.mealOptions?.length > 0
                          ? p.foodDetails.mealOptions.join(', ')
                          : 'Not provided'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Dietary Preferences</th>
                    {properties.map((p) => (
                      <td key={p.id}>
                        {DIET_LABELS[p.foodDetails?.dietType] || 'Not provided'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-attr-col">PG Rules</th>
                    {properties.map((p) => (
                      <td key={p.id}>
                        {p.rules?.length > 0 ? (
                          <ul className="compare-mini-list">
                            {p.rules.map((rule, idx) => (
                              <li key={`${rule}-${idx}`}>{rule}</li>
                            ))}
                          </ul>
                        ) : (
                          'Not provided'
                        )}
                      </td>
                    ))}
                  </tr>

                  <tr className="compare-section-row">
                    <th colSpan={properties.length + 1}>Location &amp; Contact</th>
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Full Address</th>
                    {properties.map((p) => (
                      <td key={p.id}>{p.address || 'Not provided'}</td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Nearby Landmarks</th>
                    {properties.map((p) => (
                      <td key={p.id}>
                        {p.nearbyLandmarks?.length > 0
                          ? p.nearbyLandmarks.join(', ')
                          : 'Not provided'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Map Location</th>
                    {properties.map((p) => {
                      const hasCoords =
                        typeof p.latitude === 'number' && typeof p.longitude === 'number';
                      return (
                        <td key={p.id}>
                          {hasCoords ? (
                            <a
                              href={`https://www.openstreetmap.org/?mlat=${p.latitude}&mlon=${p.longitude}#map=16/${p.latitude}/${p.longitude}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-link"
                            >
                              {p.latitude.toFixed(4)}, {p.longitude.toFixed(4)} ↗
                            </a>
                          ) : (
                            'Not provided'
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th className="compare-attr-col">Contact Phone</th>
                    {properties.map((p) => (
                      <td key={p.id}>{p.contactDetails?.phone || 'Not provided'}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
