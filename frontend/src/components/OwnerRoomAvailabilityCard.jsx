import { useEffect, useState } from 'react';
import { ownerPropertiesApi } from '../modules/owner/properties/ownerProperties.api';
import { extractApiError } from '../services/api';

const getStatusBadge = (totalBeds, occupiedBeds) => {
  if (totalBeds === '' || occupiedBeds === '' || totalBeds === null || occupiedBeds === null) {
    return { label: 'Not provided', cls: 'avail-badge--neutral' };
  }
  const t = Number(totalBeds);
  const o = Number(occupiedBeds);
  if (!Number.isInteger(t) || !Number.isInteger(o) || t < 0 || o < 0 || o > t) {
    return { label: 'Invalid', cls: 'avail-badge--red' };
  }
  const avail = t - o;
  if (avail === 0) return { label: 'Fully Occupied', cls: 'avail-badge--red' };
  if (avail <= 2) return { label: 'Limited', cls: 'avail-badge--amber' };
  return { label: 'Available', cls: 'avail-badge--green' };
};

const buildDraftRows = (property) => {
  if (!property) return [];
  const pricingMap = new Map((property.roomPricing || []).map((item) => [item.roomType, item]));
  return (property.roomTypes || []).map((roomType) => {
    const existing = pricingMap.get(roomType);
    const hasReliable =
      Number.isInteger(existing?.totalBeds) &&
      existing.totalBeds >= 0 &&
      Number.isInteger(existing?.occupiedBeds) &&
      existing.occupiedBeds >= 0;

    return {
      roomType,
      rent:
        typeof existing?.rent === 'number' && Number.isFinite(existing.rent)
          ? existing.rent
          : property.monthlyRent,
      totalBeds: hasReliable ? String(existing.totalBeds) : '',
      occupiedBeds: hasReliable ? String(existing.occupiedBeds) : '',
    };
  });
};

export function OwnerRoomAvailabilityCard({ properties, onPropertyUpdated }) {
  const [selectedPropertyId, setSelectedPropertyId] = useState(properties[0]?.id || '');
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (properties.length === 0) {
      setSelectedPropertyId('');
      setRows([]);
      return;
    }
    const stillExists = properties.some((p) => p.id === selectedPropertyId);
    if (!stillExists) {
      setSelectedPropertyId(properties[0].id);
    }
  }, [properties, selectedPropertyId]);

  const activeProperty = properties.find((p) => p.id === selectedPropertyId) || null;

  useEffect(() => {
    setRows(buildDraftRows(activeProperty));
    setError('');
    setFeedback('');
  }, [activeProperty]);

  if (properties.length === 0) {
    return null;
  }

  const handleRowChange = (roomType, field, value) => {
    setRows((prev) =>
      prev.map((row) => (row.roomType === roomType ? { ...row, [field]: value } : row))
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!activeProperty || saving) return;

    setError('');
    setFeedback('');

    const payloadRows = [];
    for (const row of rows) {
      const hasTotal = String(row.totalBeds).trim() !== '';
      const hasOccupied = String(row.occupiedBeds).trim() !== '';

      if (!hasTotal && !hasOccupied) {
        continue;
      }
      if (!hasTotal || !hasOccupied) {
        setError(`Enter both Total Beds and Occupied Beds for ${row.roomType} room.`);
        return;
      }

      const totalBeds = Number(row.totalBeds);
      const occupiedBeds = Number(row.occupiedBeds);
      if (!Number.isInteger(totalBeds) || totalBeds < 0) {
        setError(`Total Beds for ${row.roomType} room must be a non-negative whole number.`);
        return;
      }
      if (!Number.isInteger(occupiedBeds) || occupiedBeds < 0) {
        setError(`Occupied Beds for ${row.roomType} room must be a non-negative whole number.`);
        return;
      }
      if (occupiedBeds > totalBeds) {
        setError(`Occupied Beds cannot exceed Total Beds for ${row.roomType} room.`);
        return;
      }

      payloadRows.push({
        roomType: row.roomType,
        totalBeds,
        occupiedBeds,
      });
    }

    if (payloadRows.length === 0) {
      setError('Enter Total Beds and Occupied Beds for at least one room type to save.');
      return;
    }

    setSaving(true);
    try {
      const res = await ownerPropertiesApi.updatePropertyAvailability(
        activeProperty.id,
        payloadRows
      );
      if (res?.data?.property) {
        onPropertyUpdated?.(res.data.property);
      }
      setFeedback(res?.message || 'Room availability updated successfully.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to update room availability.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="panel-card">
      <div className="panel-card-header">
        <div>
          <h3>Room Availability Management</h3>
          <p>
            Update total bed capacity and occupied beds per room type. Available beds are
            calculated automatically.
          </p>
        </div>

        <div className="availability-property-select">
          <label htmlFor="availability-pg-select" className="sr-only-input">
            Select PG Property
          </label>
          <select
            id="availability-pg-select"
            className="form-input"
            value={selectedPropertyId}
            onChange={(e) => setSelectedPropertyId(e.target.value)}
          >
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.locality})
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <form onSubmit={handleSave}>
        <div className="table-scroll-wrap">
          <table className="availability-table">
            <thead>
              <tr>
                <th>Room Type</th>
                <th>Monthly Rent</th>
                <th>Total Beds</th>
                <th>Occupied Beds</th>
                <th>Available Beds</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const hasBoth =
                  String(row.totalBeds).trim() !== '' &&
                  String(row.occupiedBeds).trim() !== '';
                const totalNum = Number(row.totalBeds);
                const occNum = Number(row.occupiedBeds);
                const isValidNums =
                  hasBoth &&
                  Number.isInteger(totalNum) &&
                  Number.isInteger(occNum) &&
                  totalNum >= 0 &&
                  occNum >= 0 &&
                  occNum <= totalNum;
                const availableDisplay = isValidNums ? totalNum - occNum : '—';
                const badge = getStatusBadge(
                  hasBoth ? row.totalBeds : '',
                  hasBoth ? row.occupiedBeds : ''
                );

                return (
                  <tr key={row.roomType}>
                    <td style={{ textTransform: 'capitalize', fontWeight: 600 }}>
                      {row.roomType}
                    </td>
                    <td>₹{Number(row.rent).toLocaleString('en-IN')}</td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        aria-label={`Total beds for ${row.roomType}`}
                        className="form-input table-num-input"
                        placeholder="e.g., 10"
                        value={row.totalBeds}
                        onChange={(e) =>
                          handleRowChange(row.roomType, 'totalBeds', e.target.value)
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        aria-label={`Occupied beds for ${row.roomType}`}
                        className="form-input table-num-input"
                        placeholder="e.g., 6"
                        value={row.occupiedBeds}
                        onChange={(e) =>
                          handleRowChange(row.roomType, 'occupiedBeds', e.target.value)
                        }
                      />
                    </td>
                    <td>
                      <strong>{availableDisplay}</strong>
                    </td>
                    <td>
                      <span className={`avail-badge ${badge.cls}`}>{badge.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="form-actions-row">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving Availability...' : 'Save Availability'}
          </button>
        </div>
      </form>
    </div>
  );
}
