import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../../layouts/AuthLayout';
import { authApi } from './auth.api';
import { extractApiError } from '../../services/api';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialToken = searchParams.get('token') || '';
  const [token, setToken] = useState(initialToken);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const errors = {};
    if (!token.trim()) {
      errors.token = 'Reset token is required.';
    }
    if (!PASSWORD_REGEX.test(password)) {
      errors.password =
        'Use at least 8 characters with uppercase, lowercase, and a number.';
    }
    if (password !== confirmPassword) {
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
      const response = await authApi.resetPassword({
        token: token.trim(),
        password,
      });
      navigate('/login', {
        replace: true,
        state: { message: response.message || 'Password updated. Please sign in.' },
      });
    } catch (error) {
      setApiError(extractApiError(error, 'Reset token is invalid or expired.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a strong password for your PG Finder account."
    >
      {apiError && <div className="alert alert-error">{apiError}</div>}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {!initialToken && (
          <div className="form-field">
            <label htmlFor="reset-token">Reset token</label>
            <input
              id="reset-token"
              type="text"
              className="form-input"
              placeholder="Paste your password reset token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
            {fieldErrors.token && <p className="field-error">{fieldErrors.token}</p>}
          </div>
        )}

        <div className="form-field">
          <label htmlFor="reset-password">New password</label>
          <div className="input-row">
            <input
              id="reset-password"
              type={showPassword ? 'text' : 'password'}
              className="form-input form-input--with-toggle"
              placeholder="Min 8 chars, upper, lower & number"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
          <label htmlFor="reset-confirm-password">Confirm new password</label>
          <input
            id="reset-confirm-password"
            type={showPassword ? 'text' : 'password'}
            className="form-input"
            placeholder="Re-enter new password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          {fieldErrors.confirmPassword && (
            <p className="field-error">{fieldErrors.confirmPassword}</p>
          )}
        </div>

        <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
          {submitting ? 'Updating password...' : 'Reset Password'}
        </button>
      </form>

      <p className="auth-footer-text">
        <Link to="/login" className="text-link">
          Back to Sign In
        </Link>
      </p>
    </AuthLayout>
  );
}
