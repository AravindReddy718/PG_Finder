import { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const isGoogleConfigured =
  Boolean(GOOGLE_CLIENT_ID) && GOOGLE_CLIENT_ID !== 'your_google_oauth_client_id';

export function GoogleAuthButton({ onCredential, onError, disabled, mode = 'signin' }) {
  const [configNotice, setConfigNotice] = useState('');
  const [verifying, setVerifying] = useState(false);

  if (!isGoogleConfigured) {
    return (
      <div className="google-auth-wrapper">
        <button
          type="button"
          className="btn btn-outline google-fallback-btn"
          disabled={disabled}
          onClick={() =>
            setConfigNotice(
              'Google Sign-In is not configured yet. Set VITE_GOOGLE_CLIENT_ID and GOOGLE_CLIENT_ID in your .env files.'
            )
          }
        >
          <GoogleIcon />
          <span>Continue with Google</span>
        </button>
        {configNotice && <p className="field-hint">{configNotice}</p>}
      </div>
    );
  }

  return (
    <div className="google-auth-wrapper">
      {verifying && <div className="google-loading-note">Verifying Google account...</div>}
      <div className={disabled || verifying ? 'google-btn-disabled' : ''}>
        <GoogleLogin
          text={mode === 'signup' ? 'signup_with' : 'continue_with'}
          shape="rectangular"
          theme="outline"
          size="large"
          width="100%"
          onSuccess={async (credentialResponse) => {
            if (!credentialResponse?.credential) {
              onError?.('Google Sign-In did not return a valid credential.');
              return;
            }
            setVerifying(true);
            try {
              await onCredential(credentialResponse.credential);
            } finally {
              setVerifying(false);
            }
          }}
          onError={() => {
            onError?.('Google Sign-In was cancelled or failed. Please try again.');
          }}
        />
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.3H12z"
      />
    </svg>
  );
}
