import { Link } from 'react-router-dom';
import { useCompare } from '../context/CompareContext';

export function CompareBar() {
  const { compareCount, maxCompare, compareNotice, clearCompare, dismissNotice } = useCompare();

  if (compareCount === 0 && !compareNotice) {
    return null;
  }

  return (
    <div className="compare-bar" role="region" aria-label="Property comparison bar">
      <div className="compare-bar-inner">
        <div className="compare-bar-text">
          <strong>
            Compare PGs ({compareCount}/{maxCompare})
          </strong>
          {compareNotice ? (
            <span className="compare-bar-notice">
              {compareNotice}{' '}
              <button type="button" className="text-link clear-inline-btn" onClick={dismissNotice}>
                Dismiss
              </button>
            </span>
          ) : (
            <span>
              {compareCount < 2
                ? 'Select at least 2 PGs to compare side by side.'
                : 'Ready to compare selected PG accommodations.'}
            </span>
          )}
        </div>

        <div className="compare-bar-actions">
          {compareCount > 0 && (
            <>
              <button type="button" className="btn btn-outline" onClick={clearCompare}>
                Clear All
              </button>
              <Link to="/compare" className="btn btn-primary">
                Compare Now ({compareCount}) →
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
