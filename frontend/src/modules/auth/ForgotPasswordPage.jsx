import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../../layouts/AuthLayout';
import { authApi } from './auth.api';
import { extractApiError } from '../../services/api';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [apiError, setApiError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [smtpConfigured, setSmtpConfigured] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFieldError('');
    setApiError('');
    setSuccessMessage('');

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFieldError('Enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await authApi.forgotPassword({ email: email.trim() });
      setSuccessMessage(response.message);
      setSmtpConfigured(Boolean(response?.data?.emailDeliveryConfigured));
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to process password reset request.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your registered email address to receive password reset instructions."
    >
      {apiError && <div className="alert alert-error">{apiError}</div>}
      {successMessage && (
        <div className={`alert ${smtpConfigured ? 'alert-success' : 'alert-info'}`}>
          {successMessage}
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label htmlFor="forgot-email">Email address</label>
          <input
            id="forgot-email"
            type="email"
            className="form-input"
            placeholder="aarav@example.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {fieldError && <p className="field-error">{fieldError}</p>}
        </div>

        <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
          {submitting ? 'Submitting...' : 'Request Reset Link'}
        </button>
      </form>

      <p className="auth-footer-text">
        Already have a reset token?{' '}
        <Link to="/reset-password" className="text-link">
          Enter reset token
        </Link>
      </p>

      <p className="auth-footer-text">
        Remembered your password?{' '}
        <Link to="/login" className="text-link">
          Back to Sign In
        </Link>
      </p>
    </AuthLayout>
  );
}
