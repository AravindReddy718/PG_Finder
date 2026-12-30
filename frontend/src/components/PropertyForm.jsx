import { useEffect, useState } from 'react';
import { extractApiError } from '../services/api';
import { MapLocationPicker } from './MapLocationPicker';

const ROOM_OPTIONS = [
  { value: 'single', label: 'Single Room' },
  { value: 'double', label: 'Double Sharing' },
  { value: 'triple', label: 'Triple Sharing' },
  { value: 'shared', label: 'Shared Room' },
  { value: 'dormitory', label: 'Dormitory' },
];

const AMENITY_OPTIONS = [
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

const MEAL_OPTIONS = ['Breakfast', 'Lunch', 'Dinner'];

const SUGGESTED_RULES = [
  'Gate closes at 10:30 PM',
  'Visitors allowed in common area until 8:00 PM',
  'No smoking inside rooms',
  'No alcohol on premises',
  '1 month prior notice required before vacating',
];

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGES = 10;
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

export function PropertyForm({
  initialData = null,
  defaultContact = { phone: '', email: '' },
  submitLabel = 'Save Accommodation',
  onSubmit,
  onCancel,
}) {
  const isEdit = Boolean(initialData);

  const initialRoomPricingMap = (initialData?.roomPricing || []).reduce((acc, item) => {
    acc[item.roomType] = {
      rent: item.rent ?? '',
      totalBeds:
        item.totalBeds !== undefined && item.totalBeds !== null ? String(item.totalBeds) : '',
      occupiedBeds:
        item.occupiedBeds !== undefined && item.occupiedBeds !== null
          ? String(item.occupiedBeds)
          : '',
    };
    return acc;
  }, {});

  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    description: initialData?.description || '',
    propertyType: initialData?.propertyType || 'pg',
    address: initialData?.address || '',
    city: initialData?.city || '',
    locality: initialData?.locality || '',
    nearbyLandmarks: initialData?.nearbyLandmarks || [],
    latitude:
      initialData?.latitude !== undefined && initialData?.latitude !== null
        ? String(initialData.latitude)
        : '',
    longitude:
      initialData?.longitude !== undefined && initialData?.longitude !== null
        ? String(initialData.longitude)
        : '',
    monthlyRent: initialData?.monthlyRent ?? '',
    securityDeposit: initialData?.securityDeposit ?? '',
    additionalCharges: initialData?.additionalCharges || '',
    roomTypes: initialData?.roomTypes || ['double'],
    roomPricingMap: initialRoomPricingMap,
    amenities: initialData?.amenities || ['Wi-Fi'],
    rules: initialData?.rules || [],
    genderPreference: initialData?.genderPreference || 'co-living',
    foodAvailability: initialData?.foodAvailability || 'included',
    mealOptions: initialData?.foodDetails?.mealOptions || [],
    dietType: initialData?.foodDetails?.dietType || 'not_specified',
    contactPhone: initialData?.contactDetails?.phone || defaultContact.phone || '',
    contactEmail: initialData?.contactDetails?.email || defaultContact.email || '',
    listingStatus: initialData?.listingStatus || 'active',
  });

  const [landmarkInput, setLandmarkInput] = useState('');
  const [customAmenityInput, setCustomAmenityInput] = useState('');
  const [ruleInput, setRuleInput] = useState('');
  const [editingRuleIndex, setEditingRuleIndex] = useState(-1);
  const [editingRuleText, setEditingRuleText] = useState('');

  // Existing Cloudinary images when editing
  const [existingImages] = useState(initialData?.images || []);
  const [removedIds, setRemovedIds] = useState([]);
  const [replacements, setReplacements] = useState({});
  const [newImages, setNewImages] = useState([]);

  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      Object.values(replacements).forEach((item) => URL.revokeObjectURL(item.previewUrl));
      newImages.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, [replacements, newImages]);

  const toggleArrayValue = (field, value) => {
    setFormData((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists
          ? prev[field].filter((item) => item !== value)
          : [...prev[field], value],
      };
    });
  };

  const handleAddLandmark = () => {
    const trimmed = landmarkInput.trim();
    if (!trimmed) return;
    if (!formData.nearbyLandmarks.includes(trimmed)) {
      setFormData((prev) => ({
        ...prev,
        nearbyLandmarks: [...prev.nearbyLandmarks, trimmed],
      }));
    }
    setLandmarkInput('');
  };

  const handleRemoveLandmark = (landmark) => {
    setFormData((prev) => ({
      ...prev,
      nearbyLandmarks: prev.nearbyLandmarks.filter((item) => item !== landmark),
    }));
  };

  const handleAddCustomAmenity = () => {
    const trimmed = customAmenityInput.trim();
    if (!trimmed) return;
    if (!formData.amenities.includes(trimmed)) {
      setFormData((prev) => ({
        ...prev,
        amenities: [...prev.amenities, trimmed],
      }));
    }
    setCustomAmenityInput('');
  };

  const handleAddRule = (ruleText = ruleInput) => {
    const trimmed = ruleText.trim();
    if (!trimmed) return;
    if (!formData.rules.includes(trimmed)) {
      setFormData((prev) => ({
        ...prev,
        rules: [...prev.rules, trimmed],
      }));
    }
    if (ruleText === ruleInput) setRuleInput('');
  };

  const handleSaveRuleEdit = (index) => {
    const trimmed = editingRuleText.trim();
    if (!trimmed) return;
    setFormData((prev) => ({
      ...prev,
      rules: prev.rules.map((item, i) => (i === index ? trimmed : item)),
    }));
    setEditingRuleIndex(-1);
    setEditingRuleText('');
  };

  const handleRemoveRule = (index) => {
    setFormData((prev) => ({
      ...prev,
      rules: prev.rules.filter((_, i) => i !== index),
    }));
    if (editingRuleIndex === index) {
      setEditingRuleIndex(-1);
      setEditingRuleText('');
    }
  };

  const handleRoomPricingChange = (roomType, key, value) => {
    setFormData((prev) => ({
      ...prev,
      roomPricingMap: {
        ...prev.roomPricingMap,
        [roomType]: {
          ...prev.roomPricingMap[roomType],
          [key]: value,
        },
      },
    }));
  };

  const keptExistingCount = existingImages.filter(
    (img) => !removedIds.includes(img.publicId) && !replacements[img.publicId]
  ).length;
  const totalImagesCount =
    keptExistingCount + Object.keys(replacements).length + newImages.length;

  const validateImageFile = (file) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return 'Only JPEG, PNG, and WebP images are allowed.';
    }
    if (file.size > MAX_IMAGE_SIZE) {
      return `"${file.name}" exceeds the 5 MB limit.`;
    }
    return '';
  };

  const handleAddNewImages = (e) => {
    setApiError('');
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (totalImagesCount + files.length > MAX_IMAGES) {
      setApiError(`You can have at most ${MAX_IMAGES} images per accommodation.`);
      e.target.value = '';
      return;
    }

    const added = [];
    for (const file of files) {
      const err = validateImageFile(file);
      if (err) {
        setApiError(err);
        added.forEach((item) => URL.revokeObjectURL(item.previewUrl));
        e.target.value = '';
        return;
      }
      added.push({ file, previewUrl: URL.createObjectURL(file) });
    }

    setNewImages((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const handleRemoveNewImage = (index) => {
    setNewImages((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleToggleRemoveExisting = (publicId) => {
    setRemovedIds((prev) => {
      if (prev.includes(publicId)) {
        return prev.filter((id) => id !== publicId);
      }
      if (replacements[publicId]) {
        URL.revokeObjectURL(replacements[publicId].previewUrl);
        setReplacements((curr) => {
          const next = { ...curr };
          delete next[publicId];
          return next;
        });
      }
      return [...prev, publicId];
    });
  };

  const handleReplaceExisting = (publicId, e) => {
    setApiError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const err = validateImageFile(file);
    if (err) {
      setApiError(err);
      e.target.value = '';
      return;
    }

    setRemovedIds((prev) => prev.filter((id) => id !== publicId));
    setReplacements((prev) => {
      if (prev[publicId]) URL.revokeObjectURL(prev[publicId].previewUrl);
      return {
        ...prev,
        [publicId]: { file, previewUrl: URL.createObjectURL(file) },
      };
    });
    e.target.value = '';
  };

  const handleCancelReplacement = (publicId) => {
    setReplacements((prev) => {
      if (prev[publicId]) URL.revokeObjectURL(prev[publicId].previewUrl);
      const next = { ...prev };
      delete next[publicId];
      return next;
    });
  };

  const validate = () => {
    const errors = {};
    if (formData.name.trim().length < 3) {
      errors.name = 'Property name must be at least 3 characters.';
    }
    if (formData.description.trim().length < 10) {
      errors.description = 'Description must be at least 10 characters.';
    }
    if (formData.address.trim().length < 5) {
      errors.address = 'Address must be at least 5 characters.';
    }
    if (formData.city.trim().length < 2) {
      errors.city = 'City is required.';
    }
    if (formData.locality.trim().length < 2) {
      errors.locality = 'Locality is required.';
    }
    if (!Number.isFinite(Number(formData.monthlyRent)) || Number(formData.monthlyRent) < 500) {
      errors.monthlyRent = 'Monthly rent must be at least ₹500.';
    }
    if (
      formData.securityDeposit === '' ||
      !Number.isFinite(Number(formData.securityDeposit)) ||
      Number(formData.securityDeposit) < 0
    ) {
      errors.securityDeposit = 'Security deposit must be 0 or greater.';
    }
    if (formData.roomTypes.length === 0) {
      errors.roomTypes = 'Select at least one available room type.';
    }

    for (const roomType of formData.roomTypes) {
      const entry = formData.roomPricingMap[roomType];
      if (entry && entry.rent !== '' && entry.rent !== undefined) {
        if (!Number.isFinite(Number(entry.rent)) || Number(entry.rent) < 500) {
          errors.roomPricing = `Rent for ${roomType} room must be at least ₹500.`;
          break;
        }
      }
      const hasTotal = entry && String(entry.totalBeds ?? '').trim() !== '';
      const hasOccupied = entry && String(entry.occupiedBeds ?? '').trim() !== '';
      if (hasTotal !== hasOccupied) {
        errors.roomPricing = `Enter both total beds and occupied beds for ${roomType} room.`;
        break;
      }
      if (hasTotal && hasOccupied) {
        const totalNum = Number(entry.totalBeds);
        const occNum = Number(entry.occupiedBeds);
        if (!Number.isInteger(totalNum) || totalNum < 0) {
          errors.roomPricing = `Total beds for ${roomType} room must be a non-negative integer.`;
          break;
        }
        if (!Number.isInteger(occNum) || occNum < 0) {
          errors.roomPricing = `Occupied beds for ${roomType} room must be a non-negative integer.`;
          break;
        }
        if (occNum > totalNum) {
          errors.roomPricing = `Occupied beds cannot exceed total beds for ${roomType} room.`;
          break;
        }
      }
    }

    if (!PHONE_REGEX.test(formData.contactPhone.trim())) {
      errors.contactPhone = 'Enter a valid contact phone number.';
    }
    const latStr = String(formData.latitude).trim();
    const lngStr = String(formData.longitude).trim();
    if ((latStr && !lngStr) || (!latStr && lngStr)) {
      errors.coordinates = 'Both latitude and longitude must be provided together.';
    } else if (latStr && lngStr) {
      const latNum = Number(latStr);
      const lngNum = Number(lngStr);
      if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
        errors.coordinates = 'Latitude must be between -90 and 90.';
      } else if (!Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
        errors.coordinates = 'Longitude must be between -180 and 180.';
      }
    }
    if (
      formData.contactEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.contactEmail.trim())
    ) {
      errors.contactEmail = 'Enter a valid contact email.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setApiError('');

    if (!validate()) return;

    const roomPricing = formData.roomTypes
      .map((roomType) => {
        const entry = formData.roomPricingMap[roomType];
        if (!entry) return null;
        const hasRent = entry.rent !== '' && entry.rent !== undefined;
        const hasTotal = String(entry.totalBeds ?? '').trim() !== '';
        const hasOccupied = String(entry.occupiedBeds ?? '').trim() !== '';
        if (!hasRent && !hasTotal && !hasOccupied) return null;

        const item = { roomType };
        if (hasRent) item.rent = Number(entry.rent);
        if (hasTotal && hasOccupied) {
          item.totalBeds = Number(entry.totalBeds);
          item.occupiedBeds = Number(entry.occupiedBeds);
        }
        return item;
      })
      .filter(Boolean);

    const payload = new FormData();
    payload.append('name', formData.name.trim());
    payload.append('description', formData.description.trim());
    payload.append('propertyType', formData.propertyType);
    payload.append('address', formData.address.trim());
    payload.append('city', formData.city.trim());
    payload.append('locality', formData.locality.trim());
    payload.append('nearbyLandmarks', JSON.stringify(formData.nearbyLandmarks));
    payload.append('latitude', String(formData.latitude).trim());
    payload.append('longitude', String(formData.longitude).trim());
    payload.append('monthlyRent', String(Number(formData.monthlyRent)));
    payload.append('securityDeposit', String(Number(formData.securityDeposit)));
    payload.append('additionalCharges', formData.additionalCharges.trim());
    payload.append('roomTypes', JSON.stringify(formData.roomTypes));
    payload.append('roomPricing', JSON.stringify(roomPricing));
    payload.append('amenities', JSON.stringify(formData.amenities));
    payload.append('rules', JSON.stringify(formData.rules));
    payload.append('genderPreference', formData.genderPreference);
    payload.append('foodAvailability', formData.foodAvailability);
    payload.append(
      'foodDetails',
      JSON.stringify({
        mealOptions: formData.foodAvailability === 'not_available' ? [] : formData.mealOptions,
        dietType: formData.foodAvailability === 'not_available' ? 'not_specified' : formData.dietType,
      })
    );
    payload.append('contactPhone', formData.contactPhone.trim());
    payload.append('contactEmail', formData.contactEmail.trim());

    if (isEdit) {
      payload.append('listingStatus', formData.listingStatus);
      if (removedIds.length > 0) {
        payload.append('removePublicIds', JSON.stringify(removedIds));
      }
      const replaceIds = Object.keys(replacements);
      if (replaceIds.length > 0) {
        payload.append('replacePublicIds', JSON.stringify(replaceIds));
        replaceIds.forEach((id) => {
          payload.append('images', replacements[id].file);
        });
      }
    }

    newImages.forEach((item) => {
      payload.append('images', item.file);
    });

    setSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      setApiError(extractApiError(err, 'Unable to save PG accommodation.'));
    } finally {
      setSubmitting(false);
    }
  };

  const extraAmenities = formData.amenities.filter((item) => !AMENITY_OPTIONS.includes(item));

  return (
    <form className="property-form" onSubmit={handleSubmit} noValidate>
      {apiError && <div className="alert alert-error">{apiError}</div>}

      <div className="panel-card">
        <h3>Basic Details</h3>
        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="pg-name">PG / Property Name</label>
            <input
              id="pg-name"
              type="text"
              className="form-input"
              placeholder="e.g., GreenNest Residency"
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
            />
            {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="pg-type">Property Type</label>
            <select
              id="pg-type"
              className="form-input"
              value={formData.propertyType}
              onChange={(e) => setFormData((prev) => ({ ...prev, propertyType: e.target.value }))}
            >
              <option value="pg">Paying Guest (PG)</option>
              <option value="hostel">Hostel</option>
              <option value="coliving">Co-living Space</option>
            </select>
          </div>
        </div>

        <div className="form-field" style={{ marginTop: '1rem' }}>
          <label htmlFor="pg-description">Description</label>
          <textarea
            id="pg-description"
            rows={4}
            className="form-input"
            placeholder="Describe room furnishings, nearby transit/IT parks, and living environment..."
            value={formData.description}
            onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
          />
          {fieldErrors.description && <p className="field-error">{fieldErrors.description}</p>}
        </div>
      </div>

      <div className="panel-card">
        <h3>Location Details</h3>
        <div className="form-field" style={{ marginBottom: '1rem' }}>
          <label htmlFor="pg-address">Full Address</label>
          <input
            id="pg-address"
            type="text"
            className="form-input"
            placeholder="Madhapur, Hyderabad, Telangana"
            value={formData.address}
            onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
          />
          {fieldErrors.address && <p className="field-error">{fieldErrors.address}</p>}
        </div>

        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="pg-city">City</label>
            <input
              id="pg-city"
              type="text"
              className="form-input"
              placeholder="Hyderabad"
              value={formData.city}
              onChange={(e) => setFormData((prev) => ({ ...prev, city: e.target.value }))}
            />
            {fieldErrors.city && <p className="field-error">{fieldErrors.city}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="pg-locality">Area / Locality</label>
            <input
              id="pg-locality"
              type="text"
              className="form-input"
              placeholder="Madhapur"
              value={formData.locality}
              onChange={(e) => setFormData((prev) => ({ ...prev, locality: e.target.value }))}
            />
            {fieldErrors.locality && <p className="field-error">{fieldErrors.locality}</p>}
          </div>
        </div>

        <div className="form-field" style={{ marginTop: '1rem' }}>
          <label htmlFor="pg-landmark-input">Nearby Landmarks</label>
          <div className="inline-add-row">
            <input
              id="pg-landmark-input"
              type="text"
              className="form-input"
              placeholder="e.g., HITEC City Metro Station, Inorbit Mall"
              value={landmarkInput}
              onChange={(e) => setLandmarkInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddLandmark();
                }
              }}
            />
            <button type="button" className="btn btn-outline" onClick={handleAddLandmark}>
              Add Landmark
            </button>
          </div>
          {formData.nearbyLandmarks.length > 0 && (
            <div className="chip-selector" style={{ marginTop: '0.6rem' }}>
              {formData.nearbyLandmarks.map((landmark) => (
                <span key={landmark} className="removable-chip">
                  <span>{landmark}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${landmark}`}
                    onClick={() => handleRemoveLandmark(landmark)}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="form-field" style={{ marginTop: '1.25rem' }}>
          <label>Pin Property on Map (OpenStreetMap)</label>
          <MapLocationPicker
            latitude={formData.latitude}
            longitude={formData.longitude}
            defaultQuery={[formData.locality, formData.city].filter(Boolean).join(', ')}
            onChange={(lat, lng) =>
              setFormData((prev) => ({
                ...prev,
                latitude: lat === '' ? '' : String(lat),
                longitude: lng === '' ? '' : String(lng),
              }))
            }
          />
          <div className="form-grid-2" style={{ marginTop: '0.65rem' }}>
            <div className="form-field">
              <label htmlFor="pg-latitude">Latitude (optional)</label>
              <input
                id="pg-latitude"
                type="number"
                step="any"
                className="form-input"
                placeholder="e.g., 17.448583"
                value={formData.latitude}
                onChange={(e) => setFormData((prev) => ({ ...prev, latitude: e.target.value }))}
              />
            </div>
            <div className="form-field">
              <label htmlFor="pg-longitude">Longitude (optional)</label>
              <input
                id="pg-longitude"
                type="number"
                step="any"
                className="form-input"
                placeholder="e.g., 78.390803"
                value={formData.longitude}
                onChange={(e) => setFormData((prev) => ({ ...prev, longitude: e.target.value }))}
              />
            </div>
          </div>
          {fieldErrors.coordinates && <p className="field-error">{fieldErrors.coordinates}</p>}
        </div>
      </div>

      <div className="panel-card">
        <h3>Pricing</h3>
        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="pg-rent">Starting Monthly Rent (₹)</label>
            <input
              id="pg-rent"
              type="number"
              min="500"
              className="form-input"
              placeholder="10500"
              value={formData.monthlyRent}
              onChange={(e) => setFormData((prev) => ({ ...prev, monthlyRent: e.target.value }))}
            />
            {fieldErrors.monthlyRent && <p className="field-error">{fieldErrors.monthlyRent}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="pg-deposit">Security Deposit (₹)</label>
            <input
              id="pg-deposit"
              type="number"
              min="0"
              className="form-input"
              placeholder="15000"
              value={formData.securityDeposit}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, securityDeposit: e.target.value }))
              }
            />
            {fieldErrors.securityDeposit && (
              <p className="field-error">{fieldErrors.securityDeposit}</p>
            )}
          </div>
        </div>

        <div className="form-field" style={{ marginTop: '1rem' }}>
          <label htmlFor="pg-additional-charges">Additional Charges (optional)</label>
          <input
            id="pg-additional-charges"
            type="text"
            className="form-input"
            placeholder="e.g., Electricity as per sub-meter, ₹500 maintenance"
            value={formData.additionalCharges}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, additionalCharges: e.target.value }))
            }
          />
        </div>
      </div>

      <div className="panel-card">
        <h3>Room Details</h3>

        <div className="form-grid-2" style={{ marginBottom: '1rem' }}>
          <div className="form-field">
            <label htmlFor="pg-gender">Gender Preference</label>
            <select
              id="pg-gender"
              className="form-input"
              value={formData.genderPreference}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, genderPreference: e.target.value }))
              }
            >
              <option value="co-living">Co-living</option>
              <option value="male">Male Only</option>
              <option value="female">Female Only</option>
            </select>
          </div>

          {isEdit && (
            <div className="form-field">
              <label htmlFor="pg-status">Listing Status</label>
              <select
                id="pg-status"
                className="form-input"
                value={formData.listingStatus}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, listingStatus: e.target.value }))
                }
              >
                <option value="active">Active (Visible in search)</option>
                <option value="inactive">Inactive (Hidden from search)</option>
              </select>
            </div>
          )}
        </div>

        <div className="form-field" style={{ marginBottom: '1rem' }}>
          <label>Available Room Types</label>
          <div className="chip-selector">
            {ROOM_OPTIONS.map((room) => {
              const selected = formData.roomTypes.includes(room.value);
              return (
                <button
                  key={room.value}
                  type="button"
                  className={`select-chip ${selected ? 'select-chip--active' : ''}`}
                  onClick={() => toggleArrayValue('roomTypes', room.value)}
                >
                  {room.label}
                </button>
              );
            })}
          </div>
          {fieldErrors.roomTypes && <p className="field-error">{fieldErrors.roomTypes}</p>}
        </div>

        {formData.roomTypes.length > 0 && (
          <div className="room-pricing-block">
            <label className="field-hint" style={{ display: 'block', marginBottom: '0.6rem' }}>
              Optional: specify room-wise rent, total bed capacity, and occupied beds
            </label>
            <div className="room-pricing-rows">
              {formData.roomTypes.map((roomType) => {
                const entry = formData.roomPricingMap[roomType] || {
                  rent: '',
                  totalBeds: '',
                  occupiedBeds: '',
                };
                const hasBoth =
                  String(entry.totalBeds ?? '').trim() !== '' &&
                  String(entry.occupiedBeds ?? '').trim() !== '';
                const tNum = Number(entry.totalBeds);
                const oNum = Number(entry.occupiedBeds);
                const availPreview =
                  hasBoth &&
                  Number.isInteger(tNum) &&
                  Number.isInteger(oNum) &&
                  tNum >= 0 &&
                  oNum >= 0 &&
                  oNum <= tNum
                    ? `${tNum - oNum} avail`
                    : 'Avail: —';

                return (
                  <div key={roomType} className="room-pricing-row room-pricing-row--4col">
                    <strong style={{ textTransform: 'capitalize' }}>{roomType}</strong>
                    <input
                      type="number"
                      min="500"
                      className="form-input"
                      placeholder="Rent (₹)"
                      value={entry.rent}
                      onChange={(e) =>
                        handleRoomPricingChange(roomType, 'rent', e.target.value)
                      }
                    />
                    <input
                      type="number"
                      min="0"
                      step="1"
                      className="form-input"
                      placeholder="Total beds"
                      value={entry.totalBeds}
                      onChange={(e) =>
                        handleRoomPricingChange(roomType, 'totalBeds', e.target.value)
                      }
                    />
                    <input
                      type="number"
                      min="0"
                      step="1"
                      className="form-input"
                      placeholder="Occupied beds"
                      value={entry.occupiedBeds}
                      onChange={(e) =>
                        handleRoomPricingChange(roomType, 'occupiedBeds', e.target.value)
                      }
                    />
                    <span className="field-hint" style={{ margin: 0, whiteSpace: 'nowrap' }}>
                      {availPreview}
                    </span>
                  </div>
                );
              })}
            </div>
            {fieldErrors.roomPricing && <p className="field-error">{fieldErrors.roomPricing}</p>}
          </div>
        )}
      </div>

      <div className="panel-card">
        <h3>Food Availability</h3>
        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="pg-food">Food Plan</label>
            <select
              id="pg-food"
              className="form-input"
              value={formData.foodAvailability}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, foodAvailability: e.target.value }))
              }
            >
              <option value="included">Meals Included</option>
              <option value="optional">Optional Meal Plan</option>
              <option value="not_available">No Meals / Self-Cook</option>
            </select>
          </div>

          {formData.foodAvailability !== 'not_available' && (
            <div className="form-field">
              <label htmlFor="pg-diet">Dietary Options</label>
              <select
                id="pg-diet"
                className="form-input"
                value={formData.dietType}
                onChange={(e) => setFormData((prev) => ({ ...prev, dietType: e.target.value }))}
              >
                <option value="not_specified">Not specified</option>
                <option value="veg">Vegetarian Only</option>
                <option value="non_veg">Non-Vegetarian</option>
                <option value="both">Both Veg &amp; Non-Veg</option>
              </select>
            </div>
          )}
        </div>

        {formData.foodAvailability !== 'not_available' && (
          <div className="form-field" style={{ marginTop: '1rem' }}>
            <label>Meals Provided</label>
            <div className="chip-selector">
              {MEAL_OPTIONS.map((meal) => {
                const selected = formData.mealOptions.includes(meal);
                return (
                  <button
                    key={meal}
                    type="button"
                    className={`select-chip ${selected ? 'select-chip--active' : ''}`}
                    onClick={() => toggleArrayValue('mealOptions', meal)}
                  >
                    {meal}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="panel-card">
        <h3>Facilities &amp; Amenities</h3>
        <div className="chip-selector">
          {[...AMENITY_OPTIONS, ...extraAmenities].map((amenity) => {
            const selected = formData.amenities.includes(amenity);
            return (
              <button
                key={amenity}
                type="button"
                className={`select-chip ${selected ? 'select-chip--active' : ''}`}
                onClick={() => toggleArrayValue('amenities', amenity)}
              >
                {amenity}
              </button>
            );
          })}
        </div>

        <div className="inline-add-row" style={{ marginTop: '0.9rem' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Add another facility (e.g., Study Table, Lift, Biometric Entry)"
            value={customAmenityInput}
            onChange={(e) => setCustomAmenityInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustomAmenity();
              }
            }}
          />
          <button type="button" className="btn btn-outline" onClick={handleAddCustomAmenity}>
            Add Facility
          </button>
        </div>
      </div>

      <div className="panel-card">
        <h3>PG Rules &amp; House Policies</h3>
        <p>Add any custom rules for timings, visitors, smoking, alcohol, or notice period (optional).</p>

        <div className="inline-add-row" style={{ marginBottom: '0.75rem' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Enter a property rule (e.g., Gate closes at 10:30 PM)"
            value={ruleInput}
            onChange={(e) => setRuleInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddRule();
              }
            }}
          />
          <button type="button" className="btn btn-outline" onClick={() => handleAddRule()}>
            Add Rule
          </button>
        </div>

        <div className="chip-selector" style={{ marginBottom: '1rem' }}>
          {SUGGESTED_RULES.filter((r) => !formData.rules.includes(r)).map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              className="select-chip"
              onClick={() => handleAddRule(suggestion)}
            >
              + {suggestion}
            </button>
          ))}
        </div>

        {formData.rules.length > 0 && (
          <ul className="rules-editor-list">
            {formData.rules.map((rule, index) => (
              <li key={`${rule}-${index}`} className="rules-editor-item">
                {editingRuleIndex === index ? (
                  <div className="inline-add-row" style={{ width: '100%' }}>
                    <input
                      type="text"
                      className="form-input"
                      value={editingRuleText}
                      onChange={(e) => setEditingRuleText(e.target.value)}
                    />
                    <button
                      type="button"
                      className="mini-btn mini-btn--active"
                      onClick={() => handleSaveRuleEdit(index)}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="mini-btn"
                      onClick={() => {
                        setEditingRuleIndex(-1);
                        setEditingRuleText('');
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <span>{rule}</span>
                    <div className="rules-item-actions">
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => {
                          setEditingRuleIndex(index);
                          setEditingRuleText(rule);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="mini-btn mini-btn--danger"
                        onClick={() => handleRemoveRule(index)}
                      >
                        Remove
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="panel-card">
        <h3>Contact Details</h3>
        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="pg-contact-phone">Contact Phone</label>
            <input
              id="pg-contact-phone"
              type="tel"
              className="form-input"
              placeholder="+91 98765 43210"
              value={formData.contactPhone}
              onChange={(e) => setFormData((prev) => ({ ...prev, contactPhone: e.target.value }))}
            />
            {fieldErrors.contactPhone && <p className="field-error">{fieldErrors.contactPhone}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="pg-contact-email">Contact Email (optional)</label>
            <input
              id="pg-contact-email"
              type="email"
              className="form-input"
              placeholder="bookings@greennestpg.in"
              value={formData.contactEmail}
              onChange={(e) => setFormData((prev) => ({ ...prev, contactEmail: e.target.value }))}
            />
            {fieldErrors.contactEmail && <p className="field-error">{fieldErrors.contactEmail}</p>}
          </div>
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-card-header">
          <div>
            <h3>Property Images ({totalImagesCount}/{MAX_IMAGES})</h3>
            <p>Upload photos of rooms, bathrooms, kitchen, and common areas (JPEG, PNG, WebP, max 5 MB each).</p>
          </div>

          <label htmlFor="property-images-input" className="btn btn-outline">
            + Add Images
          </label>
          <input
            id="property-images-input"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="sr-only-input"
            onChange={handleAddNewImages}
          />
        </div>

        {isEdit && existingImages.length > 0 && (
          <div className="image-section-block">
            <h4 className="image-section-title">Existing Saved Images</h4>
            <div className="image-preview-grid">
              {existingImages.map((img) => {
                const isRemoved = removedIds.includes(img.publicId);
                const replacement = replacements[img.publicId];
                const replaceInputId = `replace-${img.publicId.replace(/[^a-zA-Z0-9]/g, '_')}`;

                return (
                  <div
                    key={img.publicId}
                    className={`image-preview-card ${isRemoved ? 'image-preview-card--removed' : ''}`}
                  >
                    <img src={replacement ? replacement.previewUrl : img.url} alt="Property" />
                    <div className="image-card-actions">
                      <label htmlFor={replaceInputId} className="mini-btn">
                        {replacement ? 'Change' : 'Replace'}
                      </label>
                      <input
                        id={replaceInputId}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only-input"
                        onChange={(e) => handleReplaceExisting(img.publicId, e)}
                      />

                      {replacement ? (
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() => handleCancelReplacement(img.publicId)}
                        >
                          Undo
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={`mini-btn ${isRemoved ? 'mini-btn--active' : 'mini-btn--danger'}`}
                          onClick={() => handleToggleRemoveExisting(img.publicId)}
                        >
                          {isRemoved ? 'Restore' : 'Remove'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {newImages.length > 0 && (
          <div className="image-section-block">
            <h4 className="image-section-title">New Images to Upload</h4>
            <div className="image-preview-grid">
              {newImages.map((item, idx) => (
                <div key={`${item.file.name}-${idx}`} className="image-preview-card">
                  <img src={item.previewUrl} alt={item.file.name} />
                  <div className="image-card-actions">
                    <span className="image-filename">{item.file.name}</span>
                    <button
                      type="button"
                      className="mini-btn mini-btn--danger"
                      onClick={() => handleRemoveNewImage(idx)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {existingImages.length === 0 && newImages.length === 0 && (
          <p className="field-hint">No images selected yet. Click &ldquo;+ Add Images&rdquo; above.</p>
        )}
      </div>

      <div className="form-actions-row">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-outline" disabled={submitting} onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
