import { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from '../../../layouts/DashboardLayout';
import { adminUsersApi } from './adminUsers.api';
import { extractApiError } from '../../../services/api';

const STATUS_TABS = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All' },
];

export function OwnerApplicationsPage() {
  const [activeTab, setActiveTab] = useState('pending');
  const [applications, setApplications] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0, all: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busyId, setBusyId] = useState('');
  const [rejectingId, setRejectingId] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  const loadApplications = useCallback(async (statusFilter) => {
    setLoading(true);
    setError('');
    try {
      const response = await adminUsersApi.getOwnerApplications(statusFilter);
      setApplications(response?.data?.applications || []);
      setCounts(
        response?.data?.counts || { pending: 0, approved: 0, rejected: 0, all: 0 }
      );
    } catch (err) {
      setError(extractApiError(err, 'Failed to load PG Owner applications.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplications(activeTab);
  }, [activeTab, loadApplications]);

  const handleApprove = async (applicantId) => {
    if (busyId) return;
    setError('');
    setFeedback('');
    setBusyId(applicantId);
    try {
      const response = await adminUsersApi.approveOwnerApplication(applicantId);
      setFeedback(response.message || 'Owner application approved.');
      setRejectingId('');
      setRejectionReason('');
      await loadApplications(activeTab);
    } catch (err) {
      setError(extractApiError(err, 'Unable to approve application.'));
    } finally {
      setBusyId('');
    }
  };

  const handleRejectSubmit = async (e, applicantId) => {
    e.preventDefault();
    if (busyId) return;
    if (rejectionReason.trim().length < 3) {
      setError('Please enter a rejection reason of at least 3 characters.');
      return;
    }

    setError('');
    setFeedback('');
    setBusyId(applicantId);
    try {
      const response = await adminUsersApi.rejectOwnerApplication(
        applicantId,
        rejectionReason.trim()
      );
      setFeedback(response.message || 'Owner application rejected.');
      setRejectingId('');
      setRejectionReason('');
      await loadApplications(activeTab);
    } catch (err) {
      setError(extractApiError(err, 'Unable to reject application.'));
    } finally {
      setBusyId('');
    }
  };

  return (
    <DashboardLayout
      title="PG Owner Applications"
      subtitle="Review, approve, or reject property owner registration requests."
    >
      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div className="filter-tabs" role="tablist" aria-label="Application status filters">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            className={`filter-tab ${activeTab === tab.key ? 'filter-tab--active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            <span>{tab.label}</span>
            <span className="filter-tab-count">{counts[tab.key] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="panel-card">
        {loading ? (
          <p>Loading owner applications...</p>
        ) : applications.length === 0 ? (
          <p>No PG Owner applications found for this filter.</p>
        ) : (
          <div className="applications-list">
            {applications.map((item) => (
              <div key={item.id} className="application-row">
                <div className="application-info">
                  <div className="application-title-line">
                    <strong>{item.name}</strong>
                    <span className={`status-badge status-badge--${item.ownerApprovalStatus}`}>
                      {item.ownerApprovalStatus}
                    </span>
                  </div>
                  <div className="application-meta">
                    <span>{item.email}</span>
                    <span>•</span>
                    <span>{item.hasGoogleLinked ? 'Google Sign-In' : 'Email & Password'}</span>
                    <span>•</span>
                    <span>Applied {new Date(item.createdAt).toLocaleDateString()}</span>
                  </div>
                  {item.ownerRejectionReason && (
                    <p className="application-reason">
                      <strong>Rejection reason:</strong> {item.ownerRejectionReason}
                    </p>
                  )}
                </div>

                <div className="application-actions">
                  {item.ownerApprovalStatus !== 'approved' && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={busyId === item.id}
                      onClick={() => handleApprove(item.id)}
                    >
                      {busyId === item.id ? 'Processing...' : 'Approve'}
                    </button>
                  )}

                  {item.ownerApprovalStatus !== 'rejected' && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={busyId === item.id}
                      onClick={() => {
                        setRejectingId(rejectingId === item.id ? '' : item.id);
                        setRejectionReason('');
                        setError('');
                      }}
                    >
                      Reject
                    </button>
                  )}
                </div>

                {rejectingId === item.id && (
                  <form
                    className="reject-inline-form"
                    onSubmit={(e) => handleRejectSubmit(e, item.id)}
                  >
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Enter reason for rejecting this PG Owner application..."
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={busyId === item.id}
                    >
                      Confirm Reject
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => {
                        setRejectingId('');
                        setRejectionReason('');
                      }}
                    >
                      Cancel
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
