import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PublicNavbar } from '../../components/PublicNavbar';
import { PropertyDetailsContent } from '../../components/PropertyDetailsContent';
import { searchApi } from '../search/search.api';
import { extractApiError } from '../../services/api';
import '../auth/auth.css';

export function PublicPropertyDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    searchApi
      .getPublicPropertyDetails(id)
      .then((res) => {
        if (active) setProperty(res?.data?.property || null);
      })
      .catch((err) => {
        if (active) {
          setError(extractApiError(err, 'Unable to load PG accommodation details.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="search-page">
      <PublicNavbar />

      <main className="search-container" style={{ paddingTop: '2rem', paddingBottom: '3rem' }}>
        <div className="page-header-actions">
          <button type="button" className="btn btn-outline" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <Link to="/search" className="btn btn-outline">
            Browse All PGs
          </Link>
        </div>

        {loading && (
          <div className="panel-card">
            <p>Loading accommodation details...</p>
          </div>
        )}

        {!loading && error && (
          <div className="panel-card empty-state-card">
            <h3>PG Unavailable</h3>
            <p>{error}</p>
            <Link to="/search" className="btn btn-primary">
              Back to PG Search
            </Link>
          </div>
        )}

        {!loading && !error && property && <PropertyDetailsContent property={property} />}
      </main>
    </div>
  );
}
