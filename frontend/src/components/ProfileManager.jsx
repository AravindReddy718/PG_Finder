import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { profileApi } from '../services/profile.api';
import { extractApiError } from '../services/api';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

export function ProfileManager() {
  const { user, refreshUser } = useAuth();
  const fileInputRef = useRef(null);

  const [profile, setProfile] = useState(user);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [isEditing, setIsEditing] = useState(false);

  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [previewUrl, setPreviewUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const res = await profileApi.getProfile();
        const loaded = res?.data?.user;
        if (active && loaded) {
          setProfile(loaded);
          setFormData({
            name: loaded.name || '',
            email: loaded.email || '',
            phone: loaded.phone || '',
            bio: loaded.bio || '',
          });
        }
      } catch (err) {
        if (active) {
          setError(extractApiError(err, 'Unable to load profile details.'));
        }
      } finally {
        if (active) setLoadingProfile(false);
      }
    };

    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const validateProfile = () => {
    const errors = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      errors.name = 'Full name must be at least 2 characters.';
    }
    if (!EMAIL_REGEX.test(formData.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (formData.phone.trim() && !PHONE_REGEX.test(formData.phone.trim())) {
      errors.phone = 'Enter a valid phone number (7–20 digits/symbols).';
    }
    if (formData.bio.trim().length > 500) {
      errors.bio = 'Bio cannot exceed 500 characters.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (savingProfile) return;
    setError('');
    setFeedback('');

    if (!validateProfile()) return;

    setSavingProfile(true);
    try {
      const res = await profileApi.updateProfile({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        bio: formData.bio.trim(),
      });
      const updated = res?.data?.user;
      if (updated) {
        setProfile(updated);
        setFormData({
          name: updated.name || '',
          email: updated.email || '',
          phone: updated.phone || '',
          bio: updated.bio || '',
        });
      }
      await refreshUser();
      setIsEditing(false);
      setFeedback(res?.message || 'Profile updated successfully.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancelEdit = () => {
    setFormData({
      name: profile?.name || '',
      email: profile?.email || '',
      phone: profile?.phone || '',
      bio: profile?.bio || '',
    });
    setFieldErrors({});
    setError('');
    setIsEditing(false);
  };

  const handleFileSelect = (e) => {
    setError('');
    setFeedback('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Invalid file type. Only JPEG, PNG, and WebP images are allowed.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setError('Image size must not exceed 5 MB.');
      e.target.value = '';
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUploadPicture = async () => {
    if (!selectedFile || uploadingImage) return;
    setError('');
    setFeedback('');
    setUploadingImage(true);
    try {
      const res = await profileApi.uploadProfilePicture(selectedFile);
      const updated = res?.data?.user;
      if (updated) setProfile(updated);
      await refreshUser();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFeedback(res?.message || 'Profile picture updated.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to upload profile picture.'));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleCancelPicture = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemovePicture = async () => {
    if (uploadingImage) return;
    setError('');
    setFeedback('');
    setUploadingImage(true);
    try {
      const res = await profileApi.deleteProfilePicture();
      const updated = res?.data?.user;
      if (updated) setProfile(updated);
      await refreshUser();
      setFeedback(res?.message || 'Profile picture removed.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to remove profile picture.'));
    } finally {
      setUploadingImage(false);
    }
  };

  if (loadingProfile) {
    return (
      <div className="panel-card">
        <p>Loading your profile...</p>
      </div>
    );
  }

  const displayedAvatar = previewUrl || profile?.profileImage?.url || profile?.avatar || '';
  const initials = (profile?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <div className="profile-layout">
      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div className="panel-card profile-avatar-card">
        <div className="profile-avatar-row">
          <div className="avatar-circle avatar-circle--lg">
            {displayedAvatar ? (
              <img src={displayedAvatar} alt={profile?.name || 'Profile'} />
            ) : (
              <span>{initials}</span>
            )}
          </div>

          <div className="profile-avatar-details">
            <div className="profile-name-line">
              <h3>{profile?.name}</h3>
              <span className="role-pill">{profile?.role?.toUpperCase()}</span>
              {profile?.isVerified && <span className="verified-badge">Verified Email</span>}
            </div>
            <p className="field-hint">
              JPEG, PNG, or WebP up to 5 MB. Stored securely in Cloudinary.
            </p>

            <div className="profile-avatar-actions">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only-input"
                id="profile-picture-input"
                onChange={handleFileSelect}
              />
              <label htmlFor="profile-picture-input" className="btn btn-outline">
                {profile?.profileImage?.url || profile?.avatar
                  ? 'Choose Replacement Photo'
                  : 'Upload Profile Photo'}
              </label>

              {selectedFile && (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={uploadingImage}
                    onClick={handleUploadPicture}
                  >
                    {uploadingImage ? 'Uploading...' : 'Save Photo'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={uploadingImage}
                    onClick={handleCancelPicture}
                  >
                    Cancel
                  </button>
                </>
              )}

              {!selectedFile && (profile?.profileImage?.url || profile?.avatar) && (
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={uploadingImage}
                  onClick={handleRemovePicture}
                >
                  {uploadingImage ? 'Removing...' : 'Remove Photo'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-card-header">
          <div>
            <h3>Personal &amp; Contact Information</h3>
            <p>Keep your name, contact details, and bio accurate for PG Finder.</p>
          </div>
          {!isEditing && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setError('');
                setFeedback('');
                setIsEditing(true);
              }}
            >
              Edit Profile
            </button>
          )}
        </div>

        {!isEditing ? (
          <div className="profile-view-grid">
            <div className="profile-info-section">
              <h4>Personal Details</h4>
              <div className="info-pair">
                <span>Full Name</span>
                <strong>{profile?.name || '—'}</strong>
              </div>
              <div className="info-pair">
                <span>Account Role</span>
                <strong style={{ textTransform: 'capitalize' }}>{profile?.role}</strong>
              </div>
              <div className="info-pair">
                <span>Bio / Description</span>
                <strong>{profile?.bio || 'No bio added yet.'}</strong>
              </div>
            </div>

            <div className="profile-info-section">
              <h4>Contact Information</h4>
              <div className="info-pair">
                <span>Email Address</span>
                <strong>{profile?.email || '—'}</strong>
              </div>
              <div className="info-pair">
                <span>Phone Number</span>
                <strong>{profile?.phone || 'Not added yet'}</strong>
              </div>
              <div className="info-pair">
                <span>Member Since</span>
                <strong>
                  {profile?.createdAt
                    ? new Date(profile.createdAt).toLocaleDateString()
                    : '—'}
                </strong>
              </div>
            </div>
          </div>
        ) : (
          <form className="profile-edit-form" onSubmit={handleSaveProfile} noValidate>
            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="profile-name">Full Name</label>
                <input
                  id="profile-name"
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                />
                {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
              </div>

              <div className="form-field">
                <label htmlFor="profile-email">Email Address</label>
                <input
                  id="profile-email"
                  type="email"
                  className="form-input"
                  value={formData.email}
                  onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                />
                {fieldErrors.email && <p className="field-error">{fieldErrors.email}</p>}
              </div>

              <div className="form-field">
                <label htmlFor="profile-phone">Phone Number</label>
                <input
                  id="profile-phone"
                  type="tel"
                  className="form-input"
                  placeholder="+91 98765 43210"
                  value={formData.phone}
                  onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
                />
                {fieldErrors.phone && <p className="field-error">{fieldErrors.phone}</p>}
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="profile-bio">Bio / Description</label>
              <textarea
                id="profile-bio"
                rows={3}
                className="form-input"
                placeholder={
                  profile?.role === 'owner'
                    ? 'Tell tenants about your PG properties and hospitality standards...'
                    : 'Share a short introduction (e.g., student, software engineer, preferred locality)...'
                }
                value={formData.bio}
                onChange={(e) => setFormData((prev) => ({ ...prev, bio: e.target.value }))}
              />
              {fieldErrors.bio && <p className="field-error">{fieldErrors.bio}</p>}
            </div>

            <div className="form-actions-row">
              <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                {savingProfile ? 'Saving changes...' : 'Save Changes'}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={savingProfile}
                onClick={handleCancelEdit}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
