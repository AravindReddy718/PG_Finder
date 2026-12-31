import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../layouts/AuthLayout';
import { GoogleAuthButton } from '../../components/GoogleAuthButton';
import { useAuth } from '../../context/AuthContext';
import { extractApiError, getPostAuthRedirectPath } from '../../services/api';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;

export function RegisterPage() {
  const { register, googleLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: location.state?.preferredRole === 'owner' ? 'owner' : 'tenant',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectNotice = location.state?.from?.pathname
    ? 'Create a Tenant account to continue to PG listings, wishlist, comparison, and bookings.'
    : '';

  const validate = () => {
    const errors = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      errors.name = 'Full name must be at least 2 characters.';
    }
    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!PASSWORD_REGEX.test(formData.password)) {
      errors.password =
        'Use at least 8 characters with uppercase, lowercase, and a number.';
    }
    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setApiError('');

    if (!validate()) return;

    setSubmitting(true);
    try {
      const user = await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        role: formData.role,
      });
      navigate(getPostAuthRedirectPath(user, location.state?.from), { replace: true });
    } catch (error) {
      setApiError(extractApiError(error, 'Registration failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    if (submitting) return;
    setApiError('');
    setSubmitting(true);
    try {
      const user = await googleLogin(credential, formData.role);
      navigate(getPostAuthRedirectPath(user, location.state?.from), { replace: true });
    } catch (error) {
      setApiError(extractApiError(error, 'Google Sign-Up failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join PG Finder as a tenant looking for a stay or as a property owner."
    >
      {redirectNotice && <div className="alert alert-success">{redirectNotice}</div>}
      {apiError && <div className="alert alert-error">{apiError}</div>}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label>I am registering as</label>
          <div className="role-segmented" role="group" aria-label="Account role">
            <button
              type="button"
              className={`role-option ${formData.role === 'tenant' ? 'role-option--active' : ''}`}
              onClick={() => setFormData((prev) => ({ ...prev, role: 'tenant' }))}
            >
              Looking for a PG (Tenant)
            </button>
            <button
              type="button"
              className={`role-option ${formData.role === 'owner' ? 'role-option--active' : ''}`}
              onClick={() => setFormData((prev) => ({ ...prev, role: 'owner' }))}
            >
              List my PG (Owner)
            </button>
          </div>
          <p className="field-hint">
            {formData.role === 'owner'
              ? 'PG Owner applications require administrator approval before accessing the Owner Dashboard.'
              : 'Tenant accounts are active immediately after registration.'}
          </p>
        </div>

        <div className="form-field">
          <label htmlFor="register-name">Full name</label>
          <input
            id="register-name"
            type="text"
            className="form-input"
            placeholder="Aarav Mehta"
            autoComplete="name"
            value={formData.name}
            onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
          />
          {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
        </div>

        <div className="form-field">
          <label htmlFor="register-email">Email address</label>
          <input
            id="register-email"
            type="email"
            className="form-input"
            placeholder="aarav@example.com"
            autoComplete="email"
            value={formData.email}
            onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
          />
          {fieldErrors.email && <p className="field-error">{fieldErrors.email}</p>}
        </div>

        <div className="form-field">
          <label htmlFor="register-password">Password</label>
          <div className="input-row">
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              className="form-input form-input--with-toggle"
              placeholder="Min 8 chars, upper, lower & number"
              autoComplete="new-password"
              value={formData.password}
              onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          {fieldErrors.password && <p className="field-error">{fieldErrors.password}</p>}
        </div>

        <div className="form-field">
          <label htmlFor="register-confirm-password">Confirm password</label>
          <input
            id="register-confirm-password"
            type={showPassword ? 'text' : 'password'}
            className="form-input"
            placeholder="Re-enter your password"
            autoComplete="new-password"
            value={formData.confirmPassword}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, confirmPassword: e.target.value }))
            }
          />
          {fieldErrors.confirmPassword && (
            <p className="field-error">{fieldErrors.confirmPassword}</p>
          )}
        </div>

        <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
          {submitting ? 'Creating account...' : 'Create Account'}
        </button>
      </form>

      <div className="auth-divider">or</div>

      <GoogleAuthButton
        mode="signup"
        disabled={submitting}
        onCredential={handleGoogleCredential}
        onError={(msg) => setApiError(msg)}
      />
      <p className="field-hint">
        Google Sign-Up uses your selected role above (
        {formData.role === 'owner' ? 'PG Owner — pending approval' : 'Tenant — instant access'}).
      </p>

      <p className="auth-footer-text">
        Already have an account?{' '}
        <Link to="/login" state={location.state} className="text-link">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
