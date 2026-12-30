import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PublicNavbar } from '../../components/PublicNavbar';
import { PropertyCard } from '../../components/PropertyCard';
import { PropertySearchMap } from '../../components/PropertySearchMap';
import { CompareBar } from '../../components/CompareBar';
import { searchApi } from './search.api';
import { extractApiError } from '../../services/api';
import '../auth/auth.css';

const PAGE_LIMIT = 9;

const AMENITY_FILTER_OPTIONS = [
  'Wi-Fi',
  'AC',
  'Laundry',
  'Parking',
  'Power Backup',
  'Housekeeping',
  'CCTV',
  'Attached Bathroom',
  'Common Kitchen',
  'Gym',
  'Fridge',
  'Water Purifier',
];

const ROOM_FILTER_OPTIONS = [
  { value: '', label: 'All room types' },
  { value: 'single', label: 'Single' },
  { value: 'double', label: 'Double' },
  { value: 'triple', label: 'Triple' },
  { value: 'shared', label: 'Shared' },
  { value: 'dormitory', label: 'Dormitory' },
];

const GENDER_FILTER_OPTIONS = [
  { value: '', label: 'All preferences' },
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'co-living', label: 'Co-living / Unisex' },
];

const FOOD_FILTER_OPTIONS = [
  { value: '', label: 'Any food option' },
  { value: 'true', label: 'Food Available' },
  { value: 'false', label: 'No Food / Self-Cook' },
];

const parseAmenitiesParam = (raw) => {
  if (!raw) return [];
  return [...new Set(raw.split(',').map((item) => item.trim()).filter(Boolean))];
};

export function SearchPGsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const appliedCity = searchParams.get('city') || '';
  const appliedLocality = searchParams.get('locality') || '';
  const appliedLandmark = searchParams.get('landmark') || '';
  const appliedMinRent = searchParams.get('minRent') || '';
  const appliedMaxRent = searchParams.get('maxRent') || '';
  const appliedGender = searchParams.get('genderPreference') || '';
  const appliedRoomType = searchParams.get('roomType') || '';
  const appliedFood = searchParams.get('foodAvailable') || '';
  const appliedMinBeds = searchParams.get('minAvailableBeds') || '';
  const appliedAmenitiesRaw = searchParams.get('amenities') || '';
  const appliedAmenities = useMemo(
    () => parseAmenitiesParam(appliedAmenitiesRaw),
    [appliedAmenitiesRaw]
  );
  const appliedSort = searchParams.get('sortBy') || 'newest';
  const appliedPage = Math.max(1, Number(searchParams.get('page')) || 1);

  // Location bar inputs
  const [cityInput, setCityInput] = useState(appliedCity);
  const [localityInput, setLocalityInput] = useState(appliedLocality);
  const [landmarkInput, setLandmarkInput] = useState(appliedLandmark);

  // Advanced filter inputs
  const [minRentInput, setMinRentInput] = useState(appliedMinRent);
  const [maxRentInput, setMaxRentInput] = useState(appliedMaxRent);
  const [genderInput, setGenderInput] = useState(appliedGender);
  const [roomTypeInput, setRoomTypeInput] = useState(appliedRoomType);
  const [foodInput, setFoodInput] = useState(appliedFood);
  const [minBedsInput, setMinBedsInput] = useState(appliedMinBeds);
  const [amenitiesInput, setAmenitiesInput] = useState(appliedAmenities);
  const [filterValidationError, setFilterValidationError] = useState('');

  // UI view state
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'list' | 'map'
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');

  const [properties, setProperties] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Sync draft form controls whenever URL parameters change (back/forward or refresh)
  useEffect(() => {
    setCityInput(appliedCity);
    setLocalityInput(appliedLocality);
    setLandmarkInput(appliedLandmark);
    setMinRentInput(appliedMinRent);
    setMaxRentInput(appliedMaxRent);
    setGenderInput(appliedGender);
    setRoomTypeInput(appliedRoomType);
    setFoodInput(appliedFood);
    setMinBedsInput(appliedMinBeds);
    setAmenitiesInput(appliedAmenities);
    setFilterValidationError('');
  }, [
    appliedCity,
    appliedLocality,
    appliedLandmark,
    appliedMinRent,
    appliedMaxRent,
    appliedGender,
    appliedRoomType,
    appliedFood,
    appliedMinBeds,
    appliedAmenities,
  ]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    searchApi
      .searchProperties({
        city: appliedCity,
        locality: appliedLocality,
        landmark: appliedLandmark,
        minRent: appliedMinRent,
        maxRent: appliedMaxRent,
        genderPreference: appliedGender,
        roomType: appliedRoomType,
        foodAvailable: appliedFood,
        minAvailableBeds: appliedMinBeds,
        amenities: appliedAmenities,
        sortBy: appliedSort,
        page: appliedPage,
        limit: PAGE_LIMIT,
      })
      .then((res) => {
        if (!active) return;
        const nextProps = res?.data?.properties || [];
        setProperties(nextProps);
        setPagination(
          res?.data?.pagination || {
            total: 0,
            page: appliedPage,
            limit: PAGE_LIMIT,
            totalPages: 0,
          }
        );
        setSelectedPropertyId((prev) =>
          nextProps.some((item) => item.id === prev) ? prev : ''
        );
      })
      .catch((err) => {
        if (active) {
          setError(extractApiError(err, 'Unable to search PG accommodations right now.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    appliedCity,
    appliedLocality,
    appliedLandmark,
    appliedMinRent,
    appliedMaxRent,
    appliedGender,
    appliedRoomType,
    appliedFood,
    appliedMinBeds,
    appliedAmenities,
    appliedSort,
    appliedPage,
  ]);

  const buildParams = ({
    city = appliedCity,
    locality = appliedLocality,
    landmark = appliedLandmark,
    minRent = appliedMinRent,
    maxRent = appliedMaxRent,
    genderPreference = appliedGender,
    roomType = appliedRoomType,
    foodAvailable = appliedFood,
    minAvailableBeds = appliedMinBeds,
    amenities = appliedAmenities,
    sortBy = appliedSort,
    page = 1,
  }) => {
    const next = {};
    if (city?.trim()) next.city = city.trim();
    if (locality?.trim()) next.locality = locality.trim();
    if (landmark?.trim()) next.landmark = landmark.trim();
    if (String(minRent).trim()) next.minRent = String(minRent).trim();
    if (String(maxRent).trim()) next.maxRent = String(maxRent).trim();
    if (genderPreference) next.genderPreference = genderPreference;
    if (roomType) next.roomType = roomType;
    if (foodAvailable) next.foodAvailable = foodAvailable;
    if (String(minAvailableBeds).trim()) {
      next.minAvailableBeds = String(minAvailableBeds).trim();
    }
    if (Array.isArray(amenities) && amenities.length > 0) {
      next.amenities = amenities.join(',');
    }
    if (sortBy && sortBy !== 'newest') next.sortBy = sortBy;
    if (page && page > 1) next.page = String(page);
    return next;
  };

  const validateBudgetRange = () => {
    const minVal = minRentInput.trim() === '' ? null : Number(minRentInput);
    const maxVal = maxRentInput.trim() === '' ? null : Number(maxRentInput);

    if (minVal !== null && (!Number.isFinite(minVal) || minVal < 0)) {
      setFilterValidationError('Minimum budget must be a valid non-negative amount.');
      return false;
    }
    if (maxVal !== null && (!Number.isFinite(maxVal) || maxVal < 0)) {
      setFilterValidationError('Maximum budget must be a valid non-negative amount.');
      return false;
    }
    if (minVal !== null && maxVal !== null && minVal > maxVal) {
      setFilterValidationError('Minimum budget cannot exceed maximum budget.');
      return false;
    }

    const bedsStr = String(minBedsInput).trim();
    if (bedsStr !== '') {
      const bedsNum = Number(bedsStr);
      if (!Number.isInteger(bedsNum) || bedsNum < 0) {
        setFilterValidationError('Minimum available beds must be a non-negative whole number.');
        return false;
      }
    }

    setFilterValidationError('');
    return true;
  };

  const applyAllSearchControls = (e) => {
    if (e) e.preventDefault();
    if (!validateBudgetRange()) return;

    setSearchParams(
      buildParams({
        city: cityInput,
        locality: localityInput,
        landmark: landmarkInput,
        minRent: minRentInput,
        maxRent: maxRentInput,
        genderPreference: genderInput,
        roomType: roomTypeInput,
        foodAvailable: foodInput,
        minAvailableBeds: minBedsInput,
        amenities: amenitiesInput,
        sortBy: appliedSort,
        page: 1,
      })
    );
    setFiltersOpen(false);
  };

  const handleClearAll = () => {
    setCityInput('');
    setLocalityInput('');
    setLandmarkInput('');
    setMinRentInput('');
    setMaxRentInput('');
    setGenderInput('');
    setRoomTypeInput('');
    setFoodInput('');
    setMinBedsInput('');
    setAmenitiesInput([]);
    setFilterValidationError('');
    setSearchParams({});
  };

  const handleSortChange = (e) => {
    setSearchParams(buildParams({ sortBy: e.target.value, page: 1 }));
  };

  const handlePageChange = (nextPage) => {
    setSearchParams(buildParams({ page: nextPage }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleAmenity = (amenity) => {
    setAmenitiesInput((prev) =>
      prev.includes(amenity) ? prev.filter((item) => item !== amenity) : [...prev, amenity]
    );
  };

  const activeChips = [];
  if (appliedCity) activeChips.push({ key: 'city', label: `City: ${appliedCity}` });
  if (appliedLocality) activeChips.push({ key: 'locality', label: `Locality: ${appliedLocality}` });
  if (appliedLandmark) activeChips.push({ key: 'landmark', label: `Landmark: ${appliedLandmark}` });
  if (appliedMinRent) activeChips.push({ key: 'minRent', label: `Min ₹${appliedMinRent}` });
  if (appliedMaxRent) activeChips.push({ key: 'maxRent', label: `Max ₹${appliedMaxRent}` });
  if (appliedGender) activeChips.push({ key: 'genderPreference', label: `Gender: ${appliedGender}` });
  if (appliedRoomType) activeChips.push({ key: 'roomType', label: `Room: ${appliedRoomType}` });
  if (appliedFood === 'true') activeChips.push({ key: 'foodAvailable', label: 'Food Available' });
  if (appliedFood === 'false') activeChips.push({ key: 'foodAvailable', label: 'No Food' });
  if (appliedMinBeds && Number(appliedMinBeds) >= 1) {
    activeChips.push({
      key: 'minAvailableBeds',
      label: `${appliedMinBeds}+ Available Beds`,
    });
  }
  appliedAmenities.forEach((amenity) => {
    activeChips.push({ key: `amenity:${amenity}`, label: amenity, amenity });
  });

  const handleRemoveChip = (chip) => {
    if (chip.amenity) {
      const nextAmenities = appliedAmenities.filter((a) => a !== chip.amenity);
      setSearchParams(buildParams({ amenities: nextAmenities, page: 1 }));
      return;
    }
    setSearchParams(buildParams({ [chip.key]: '', page: 1 }));
  };

  const handleSelectPropertyOnMap = (propertyId) => {
    setSelectedPropertyId(propertyId);
    if (viewMode === 'list') {
      setViewMode('map');
    }
  };

  const advancedFilterCount =
    (appliedMinRent ? 1 : 0) +
    (appliedMaxRent ? 1 : 0) +
    (appliedGender ? 1 : 0) +
    (appliedRoomType ? 1 : 0) +
    (appliedFood ? 1 : 0) +
    (appliedMinBeds ? 1 : 0) +
    appliedAmenities.length;

  return (
    <div className="search-page">
      <PublicNavbar />

      <section className="search-hero-band">
        <div className="search-container">
          <h1>Search PG Accommodations</h1>
          <p>
            Search by city, locality, or nearby landmark, filter by budget and preferences, and
            explore locations on the interactive map.
          </p>

          <form className="search-bar-form" onSubmit={applyAllSearchControls}>
            <div className="form-field">
              <label htmlFor="search-city">City</label>
              <input
                id="search-city"
                type="text"
                className="form-input"
                placeholder="e.g., Hyderabad, Bengaluru"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="search-locality">Area / Locality</label>
              <input
                id="search-locality"
                type="text"
                className="form-input"
                placeholder="e.g., Madhapur, Koramangala"
                value={localityInput}
                onChange={(e) => setLocalityInput(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="search-landmark">Nearby Landmark</label>
              <input
                id="search-landmark"
                type="text"
                className="form-input"
                placeholder="e.g., Metro Station, IT Park"
                value={landmarkInput}
                onChange={(e) => setLandmarkInput(e.target.value)}
              />
            </div>

            <div className="search-bar-actions">
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Searching...' : 'Search'}
              </button>
              {activeChips.length > 0 && (
                <button type="button" className="btn btn-outline" onClick={handleClearAll}>
                  Clear All
                </button>
              )}
            </div>
          </form>
        </div>
      </section>

      <main className="search-container search-results-section">
        <div className="results-toolbar">
          <div className="results-summary-group">
            <strong>
              {loading
                ? 'Searching accommodations...'
                : `${pagination.total} ${pagination.total === 1 ? 'PG' : 'PGs'} found`}
            </strong>

            <button
              type="button"
              className="btn btn-outline mobile-filter-toggle"
              onClick={() => setFiltersOpen((prev) => !prev)}
            >
              Filters {advancedFilterCount > 0 ? `(${advancedFilterCount})` : ''}
            </button>
          </div>

          <div className="toolbar-right-controls">
            <div className="view-toggle-group" role="group" aria-label="View mode">
              <button
                type="button"
                className={`view-toggle-btn view-toggle-split ${
                  viewMode === 'split' ? 'view-toggle-btn--active' : ''
                }`}
                onClick={() => setViewMode('split')}
              >
                Split View
              </button>
              <button
                type="button"
                className={`view-toggle-btn ${
                  viewMode === 'list' ? 'view-toggle-btn--active' : ''
                }`}
                onClick={() => setViewMode('list')}
              >
                List View
              </button>
              <button
                type="button"
                className={`view-toggle-btn ${
                  viewMode === 'map' ? 'view-toggle-btn--active' : ''
                }`}
                onClick={() => setViewMode('map')}
              >
                Map View
              </button>
            </div>

            <div className="sort-control">
              <label htmlFor="search-sort">Sort by</label>
              <select
                id="search-sort"
                className="form-input"
                value={appliedSort}
                onChange={handleSortChange}
              >
                <option value="newest">Recently added</option>
                <option value="rent_asc">Lowest rent first</option>
                <option value="rent_desc">Highest rent first</option>
              </select>
            </div>
          </div>
        </div>

        {activeChips.length > 0 && (
          <div className="active-filters-bar">
            {activeChips.map((chip) => (
              <span key={chip.key} className="removable-chip">
                <span>{chip.label}</span>
                <button
                  type="button"
                  aria-label={`Remove ${chip.label}`}
                  onClick={() => handleRemoveChip(chip)}
                >
                  ×
                </button>
              </span>
            ))}
            <button type="button" className="text-link clear-inline-btn" onClick={handleClearAll}>
              Clear All
            </button>
          </div>
        )}

        <div className="search-workspace-grid">
          <aside className={`filters-sidebar ${filtersOpen ? 'filters-sidebar--open' : ''}`}>
            <form className="panel-card filters-card" onSubmit={applyAllSearchControls}>
              <div className="panel-card-header" style={{ marginBottom: '1rem' }}>
                <h3>Filters</h3>
                {advancedFilterCount > 0 && (
                  <button
                    type="button"
                    className="text-link clear-inline-btn"
                    onClick={handleClearAll}
                  >
                    Clear All
                  </button>
                )}
              </div>

              {filterValidationError && (
                <div className="alert alert-error">{filterValidationError}</div>
              )}

              <div className="filter-group">
                <span className="filter-group-label">Monthly Budget (₹)</span>
                <div className="budget-inputs-row">
                  <div className="form-field">
                    <label htmlFor="filter-min-rent">Min Rent</label>
                    <input
                      id="filter-min-rent"
                      type="number"
                      min="0"
                      className="form-input"
                      placeholder="e.g., 5000"
                      value={minRentInput}
                      onChange={(e) => setMinRentInput(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="filter-max-rent">Max Rent</label>
                    <input
                      id="filter-max-rent"
                      type="number"
                      min="0"
                      className="form-input"
                      placeholder="e.g., 15000"
                      value={maxRentInput}
                      onChange={(e) => setMaxRentInput(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="filter-group">
                <label htmlFor="filter-gender" className="filter-group-label">
                  Gender Preference
                </label>
                <select
                  id="filter-gender"
                  className="form-input"
                  value={genderInput}
                  onChange={(e) => setGenderInput(e.target.value)}
                >
                  {GENDER_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value || 'all'} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label htmlFor="filter-room-type" className="filter-group-label">
                  Room Sharing
                </label>
                <select
                  id="filter-room-type"
                  className="form-input"
                  value={roomTypeInput}
                  onChange={(e) => setRoomTypeInput(e.target.value)}
                >
                  {ROOM_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value || 'all'} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label htmlFor="filter-food" className="filter-group-label">
                  Food Availability
                </label>
                <select
                  id="filter-food"
                  className="form-input"
                  value={foodInput}
                  onChange={(e) => setFoodInput(e.target.value)}
                >
                  {FOOD_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value || 'all'} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label htmlFor="filter-min-beds" className="filter-group-label">
                  Bed Availability
                </label>
                <input
                  id="filter-min-beds"
                  type="number"
                  min="0"
                  step="1"
                  className="form-input"
                  placeholder="Min available beds (e.g., 1)"
                  value={minBedsInput}
                  onChange={(e) => setMinBedsInput(e.target.value)}
                />
                <label className="checkbox-row" style={{ marginTop: '0.45rem' }}>
                  <input
                    type="checkbox"
                    checked={Number(minBedsInput) >= 1}
                    onChange={(e) => setMinBedsInput(e.target.checked ? '1' : '')}
                  />
                  <span>Only show PGs with available beds</span>
                </label>
              </div>

              <div className="filter-group">
                <span className="filter-group-label">Amenities (matches all selected)</span>
                <div className="amenities-checkbox-list">
                  {AMENITY_FILTER_OPTIONS.map((amenity) => {
                    const checked = amenitiesInput.includes(amenity);
                    return (
                      <label key={amenity} className="checkbox-row">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAmenity(amenity)}
                        />
                        <span>{amenity}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="filter-submit-actions">
                <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                  Apply Filters
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-full"
                  onClick={handleClearAll}
                >
                  Clear All
                </button>
              </div>
            </form>
          </aside>

          <section className="search-main-area">
            {error && <div className="alert alert-error">{error}</div>}

            {loading ? (
              <div className="panel-card">
                <p>Loading matching PG accommodations...</p>
              </div>
            ) : properties.length === 0 ? (
              <div className="panel-card empty-state-card">
                <h3>No matching PG accommodations found</h3>
                <p>
                  Try adjusting your budget, room sharing, amenities, or location filters to see
                  more options.
                </p>
                {activeChips.length > 0 && (
                  <button type="button" className="btn btn-primary" onClick={handleClearAll}>
                    Clear All Filters
                  </button>
                )}
              </div>
            ) : (
              <div
                className={`results-view-layout results-view-layout--${viewMode}`}
              >
                {viewMode !== 'map' && (
                  <div className="results-list-pane">
                    <div
                      className={`property-grid ${
                        viewMode === 'split' ? 'property-grid--split' : ''
                      }`}
                    >
                      {properties.map((property) => (
                        <PropertyCard
                          key={property.id}
                          property={property}
                          isSelected={property.id === selectedPropertyId}
                          onSelectForMap={handleSelectPropertyOnMap}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {viewMode !== 'list' && (
                  <div className="results-map-pane">
                    <PropertySearchMap
                      properties={properties}
                      selectedPropertyId={selectedPropertyId}
                      onSelectProperty={(id) => setSelectedPropertyId(id)}
                    />
                  </div>
                )}
              </div>
            )}

            {!loading && pagination.totalPages > 1 && (
              <nav className="pagination-bar" aria-label="Search results pagination">
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={pagination.page <= 1}
                  onClick={() => handlePageChange(pagination.page - 1)}
                >
                  Previous
                </button>

                <span className="pagination-summary">
                  Page {pagination.page} of {pagination.totalPages}
                </span>

                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => handlePageChange(pagination.page + 1)}
                >
                  Next
                </button>
              </nav>
            )}
          </section>
        </div>
      </main>

      <CompareBar />
    </div>
  );
}
