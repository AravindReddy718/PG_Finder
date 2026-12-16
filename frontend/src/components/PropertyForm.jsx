import { useEffect, useState } from 'react';
import { extractApiError } from '../services/api';

const ROOM_OPTIONS = [
  { value: 'single', label: 'Single Room' },
  { value: 'double', label: 'Double Sharing' },
  { value: 'triple', label: 'Triple Sharing' },
  { value: 'dormitory', label: 'Dormitory' },
];

const AMENITY_OPTIONS = [
  'Wi-Fi',
  'AC',
  'Laundry',
  'Power Backup',
  'CCTV',
  'Parking',
  'Housekeeping',
  'Fridge',
  'Gym',
  'Water Purifier',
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

  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    description: initialData?.description || '',
    propertyType: initialData?.propertyType || 'pg',
    address: initialData?.address || '',
    city: initialData?.city || '',
    locality: initialData?.locality || '',
    monthlyRent: initialData?.monthlyRent ?? '',
    securityDeposit: initialData?.securityDeposit ?? '',
    roomTypes: initialData?.roomTypes || ['double'],
    amenities: initialData?.amenities || ['Wi-Fi'],
    genderPreference: initialData?.genderPreference || 'co-living',
    foodAvailability: initialData?.foodAvailability || 'included',
    contactPhone: initialData?.contactDetails?.phone || defaultContact.phone || '',
    contactEmail: initialData?.contactDetails?.email || defaultContact.email || '',
    listingStatus: initialData?.listingStatus || 'active',
  });

  // Existing Cloudinary images when editing
  const [existingImages] = useState(initialData?.images || []);
  const [removedIds, setRemovedIds] = useState([]);
  const [replacements, setReplacements] = useState({}); // { [publicId]: { file, previewUrl } }
  const [newImages, setNewImages] = useState([]); // [{ file, previewUrl }]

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
    if (!PHONE_REGEX.test(formData.contactPhone.trim())) {
      errors.contactPhone = 'Enter a valid contact phone number.';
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

    const payload = new FormData();
    payload.append('name', formData.name.trim());
    payload.append('description', formData.description.trim());
    payload.append('propertyType', formData.propertyType);
    payload.append('address', formData.address.trim());
    payload.append('city', formData.city.trim());
    payload.append('locality', formData.locality.trim());
    payload.append('monthlyRent', String(Number(formData.monthlyRent)));
    payload.append('securityDeposit', String(Number(formData.securityDeposit)));
    payload.append('roomTypes', JSON.stringify(formData.roomTypes));
    payload.append('amenities', JSON.stringify(formData.amenities));
    payload.append('genderPreference', formData.genderPreference);
    payload.append('foodAvailability', formData.foodAvailability);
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
            placeholder="Describe room furnishings, nearby metro/IT parks, house rules, and meal timings..."
            value={formData.description}
            onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
          />
          {fieldErrors.description && <p className="field-error">{fieldErrors.description}</p>}
        </div>
      </div>

      <div className="panel-card">
        <h3>Location &amp; Pricing</h3>
        <div className="form-field" style={{ marginBottom: '1rem' }}>
          <label htmlFor="pg-address">Street Address</label>
          <input
            id="pg-address"
            type="text"
            className="form-input"
            placeholder="14th Main Road, HAL 2nd Stage"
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
              placeholder="Bengaluru"
              value={formData.city}
              onChange={(e) => setFormData((prev) => ({ ...prev, city: e.target.value }))}
            />
            {fieldErrors.city && <p className="field-error">{fieldErrors.city}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="pg-locality">Locality / Area</label>
            <input
              id="pg-locality"
              type="text"
              className="form-input"
              placeholder="Indiranagar"
              value={formData.locality}
              onChange={(e) => setFormData((prev) => ({ ...prev, locality: e.target.value }))}
            />
            {fieldErrors.locality && <p className="field-error">{fieldErrors.locality}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="pg-rent">Monthly Rent (₹)</label>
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
      </div>

      <div className="panel-card">
        <h3>Rooms, Preferences &amp; Amenities</h3>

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

          <div className="form-field">
            <label htmlFor="pg-food">Food Availability</label>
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
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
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

        <div className="form-field">
          <label>Amenities</label>
          <div className="chip-selector">
            {AMENITY_OPTIONS.map((amenity) => {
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
        </div>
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
                    <img
                      src={replacement ? replacement.previewUrl : img.url}
                      alt="Property"
                    />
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
