import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../layouts/AuthLayout';
import { GoogleAuthButton } from '../../components/GoogleAuthButton';
import { useAuth } from '../../context/AuthContext';
import { extractApiError, getPostAuthRedirectPath } from '../../services/api';

export function LoginPage() {
  const { login, googleLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const infoMessage =
    location.state?.message ||
    (location.state?.from?.pathname ? 'Please sign in to access PG listings and accommodation details.' : '');

  const validate = () => {
    const errors = {};
    if (!formData.email.trim()) {
      errors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!formData.password) {
      errors.password = 'Password is required.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const redirectAfterLogin = (user) => {
    const target = getPostAuthRedirectPath(user, location.state?.from);
    navigate(target, { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setApiError('');

    if (!validate()) return;

    setSubmitting(true);
    try {
      const user = await login({
        email: formData.email.trim(),
        password: formData.password,
      });
      redirectAfterLogin(user);
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to sign in. Check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    if (submitting) return;
    setApiError('');
    setSubmitting(true);
    try {
      const user = await googleLogin(credential);
      redirectAfterLogin(user);
    } catch (error) {
      setApiError(extractApiError(error, 'Google Sign-In failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to manage your PG searches, bookings, or properties."
    >
      {infoMessage && <div className="alert alert-success">{infoMessage}</div>}
      {apiError && <div className="alert alert-error">{apiError}</div>}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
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
          <label htmlFor="login-password">Password</label>
          <div className="input-row">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              className="form-input form-input--with-toggle"
              placeholder="Enter your password"
              autoComplete="current-password"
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

        <div className="form-meta-row">
          <span />
          <Link to="/forgot-password" className="text-link">
            Forgot password?
          </Link>
        </div>

        <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
          {submitting ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <div className="auth-divider">or</div>

      <GoogleAuthButton
        mode="signin"
        disabled={submitting}
        onCredential={handleGoogleCredential}
        onError={(msg) => setApiError(msg)}
      />

      <p className="auth-footer-text">
        Don&apos;t have an account?{' '}
        <Link to="/register" state={location.state} className="text-link">
          Create account
        </Link>
      </p>
    </AuthLayout>
  );
}
