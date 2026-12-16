import { useEffect, useState } from 'react';
import { authApi } from '../modules/auth/auth.api';
import { extractApiError } from '../services/api';

export function RoleVerificationPanel({ role }) {
  const [status, setStatus] = useState({ loading: true, message: '', error: '' });

  useEffect(() => {
    let active = true;
    const checkAccess = async () => {
      try {
        const res = await authApi.verifyRoleAccess(role);
        if (active) {
          setStatus({ loading: false, message: res.message, error: '' });
        }
      } catch (err) {
        if (active) {
          setStatus({
            loading: false,
            message: '',
            error: extractApiError(err, 'Role verification failed.'),
          });
        }
      }
    };

    checkAccess();
    return () => {
      active = false;
    };
  }, [role]);

  return (
    <div className="panel-card">
      <h3>Server-Side Role Authorization</h3>
      <p>
        Access to this workspace is enforced both by React route guards and verified on the
        backend via <code>/api/auth/{role}-check</code>.
      </p>
      <div className="rbac-status-row">
        {status.loading && <span className="locality-chip">Verifying server session...</span>}
        {!status.loading && status.message && (
          <span className="verified-badge">{status.message}</span>
        )}
        {!status.loading && status.error && (
          <span className="alert alert-error">{status.error}</span>
        )}
      </div>
    </div>
  );
}
