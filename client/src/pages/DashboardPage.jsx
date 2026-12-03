import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Edit3, Plus, Trash2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatDisplayDate, getTodayDateString } from '../utils/date';
import {
  SLOT_SHORT_DESCRIPTIONS,
  TIME_SLOTS,
  getGlucoseStatus,
} from '../utils/glucose';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import ReadingFormModal from '../components/ReadingFormModal';
import StatusAlert from '../components/StatusAlert';

export default function DashboardPage() {
  const { user } = useAuth();
  const today = getTodayDateString();

  const [selectedDate, setSelectedDate] = useState(today);
  const [dailyReport, setDailyReport] = useState(null);
  const [recentReadings, setRecentReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [defaultSlot, setDefaultSlot] = useState(TIME_SLOTS[0]);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [reportRes, recentRes] = await Promise.all([
        api.get('/reports/daily', { params: { date: selectedDate } }),
        api.get('/readings', { params: { sortBy: 'date', order: 'desc', limit: 6 } }),
      ]);
      setDailyReport(reportRes.data.report);
      setRecentReadings(recentRes.data.readings);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const readingsBySlot = {};
  for (const reading of dailyReport?.readings || []) {
    readingsBySlot[reading.time_slot] = reading;
  }

  const openAddModal = (slot = TIME_SLOTS[0]) => {
    const firstEmpty =
      TIME_SLOTS.find((s) => !readingsBySlot[s]) || TIME_SLOTS[0];
    setEditingReading(null);
    setDefaultSlot(slot || firstEmpty);
    setModalOpen(true);
  };

  const openEditModal = (reading) => {
    setEditingReading(reading);
    setDefaultSlot(reading.time_slot);
    setModalOpen(true);
  };

  const handleSaveReading = async (payload) => {
    try {
      if (payload.id) {
        await api.put(`/readings/${payload.id}`, {
          reading_date: payload.reading_date,
          time_slot: payload.time_slot,
          glucose_value: payload.glucose_value,
        });
        setFeedback('Reading updated successfully.');
      } else {
        await api.post('/readings', {
          reading_date: payload.reading_date,
          time_slot: payload.time_slot,
          glucose_value: payload.glucose_value,
        });
        setFeedback('Reading added successfully.');
      }
      await loadDashboardData();
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to save reading.'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/readings/${deleteTarget.id}`);
      setDeleteTarget(null);
      setFeedback('Reading deleted successfully.');
      await loadDashboardData();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete reading.'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const totalToday = dailyReport?.totalReadings ?? 0;

  return (
    <main className="main-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.name}</h1>
          <p className="page-subtitle">
            Daily overview for <strong>{formatDisplayDate(selectedDate)}</strong>
            {selectedDate === today ? ' (Today)' : ''}
          </p>
        </div>

        <div className="header-actions">
          <div className="field-group" style={{ gap: '0.25rem' }}>
            <label htmlFor="dashboard-date" className="visually-hidden">
              Selected date
            </label>
            <input
              id="dashboard-date"
              type="date"
              max={today}
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="field-input"
              style={{ minBlockSize: '44px' }}
            />
          </div>
          {selectedDate !== today && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSelectedDate(today)}
            >
              <Calendar size={16} aria-hidden="true" />
              Today
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openAddModal()}
          >
            <Plus size={18} aria-hidden="true" />
            Quick add reading
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBlockEnd: '1.25rem' }}>
        <StatusAlert variant="error" message={error} />
        <StatusAlert variant="success" message={feedback} />
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your daily dashboard..." />
      ) : (
        <>
          {/* Summary Stats */}
          <section aria-label="Selected day summary" className="stats-grid">
            <div className="stat-card stat-card-highlight">
              <span className="stat-label">Readings logged</span>
              <div className="stat-value">
                {totalToday}
                <span className="stat-unit">/ 4 slots</span>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-label">Highest reading</span>
              <div className="stat-value">
                {dailyReport?.highest !== null && dailyReport?.highest !== undefined ? (
                  <>
                    {dailyReport.highest}
                    <span className="stat-unit">mg/dL</span>
                  </>
                ) : (
                  '—'
                )}
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-label">Lowest reading</span>
              <div className="stat-value">
                {dailyReport?.lowest !== null && dailyReport?.lowest !== undefined ? (
                  <>
                    {dailyReport.lowest}
                    <span className="stat-unit">mg/dL</span>
                  </>
                ) : (
                  '—'
                )}
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-label">Daily average</span>
              <div className="stat-value">
                {dailyReport?.average !== null && dailyReport?.average !== undefined ? (
                  <>
                    {Number(dailyReport.average).toFixed(1)}
                    <span className="stat-unit">mg/dL</span>
                  </>
                ) : (
                  '—'
                )}
              </div>
            </div>
          </section>

          {/* Four Time-Slot Cards */}
          <section aria-labelledby="slots-heading">
            <h2 id="slots-heading" className="section-heading">
              Daily Time Slots
            </h2>
            <div className="slots-grid">
              {TIME_SLOTS.map((slot) => {
                const reading = readingsBySlot[slot];
                const status = reading ? getGlucoseStatus(reading.glucose_value) : null;

                return (
                  <article
                    key={slot}
                    className={`slot-card ${reading ? 'slot-card-filled' : ''}`}
                  >
                    <div className="slot-card-header">
                      <div>
                        <h3 className="slot-name">{slot}</h3>
                        <p className="slot-desc">{SLOT_SHORT_DESCRIPTIONS[slot]}</p>
                      </div>
                      {status && (
                        <span className={`badge badge-${status.tone}`}>
                          {status.label}
                        </span>
                      )}
                    </div>

                    {reading ? (
                      <>
                        <div className="slot-reading-value">
                          {reading.glucose_value}
                          <span className="stat-unit">mg/dL</span>
                        </div>
                        <div className="slot-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEditModal(reading)}
                          >
                            <Edit3 size={14} aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ color: 'var(--danger-700)' }}
                            onClick={() => setDeleteTarget(reading)}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="slot-empty-text">No reading logged for this slot.</p>
                        <div className="slot-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openAddModal(slot)}
                          >
                            <Plus size={14} aria-hidden="true" />
                            Add reading
                          </button>
                        </div>
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          {/* Recent Reading History */}
          <section className="card" aria-labelledby="recent-heading">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                flexWrap: 'wrap',
                marginBlockEnd: '1rem',
              }}
            >
              <h2 id="recent-heading" className="section-heading" style={{ margin: 0 }}>
                Recent Reading History
              </h2>
              <Link to="/readings" className="btn btn-secondary btn-sm">
                Manage all readings
              </Link>
            </div>

            {recentReadings.length === 0 ? (
              <EmptyState
                title="No readings recorded yet"
                description="Log your first blood glucose reading to begin building your daily and monthly history."
                action={
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => openAddModal()}
                  >
                    <Plus size={16} aria-hidden="true" />
                    Log first reading
                  </button>
                }
              />
            ) : (
              <>
                <div className="table-wrap">
                  <table className="readings-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Time Slot</th>
                        <th>Glucose</th>
                        <th>Status</th>
                        <th style={{ textAlign: 'end' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentReadings.map((item) => {
                        const status = getGlucoseStatus(item.glucose_value);
                        return (
                          <tr key={item.id}>
                            <td>{formatDisplayDate(item.reading_date)}</td>
                            <td>{item.time_slot}</td>
                            <td className="reading-value-cell">
                              {item.glucose_value} mg/dL
                            </td>
                            <td>
                              <span className={`badge badge-${status.tone}`}>
                                {status.label}
                              </span>
                            </td>
                            <td>
                              <div className="table-actions">
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => openEditModal(item)}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  style={{ color: 'var(--danger-700)' }}
                                  onClick={() => setDeleteTarget(item)}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="mobile-reading-list">
                  {recentReadings.map((item) => {
                    const status = getGlucoseStatus(item.glucose_value);
                    return (
                      <div key={item.id} className="mobile-reading-card">
                        <div className="slot-card-header">
                          <div>
                            <strong>{item.time_slot}</strong>
                            <div className="slot-desc">
                              {formatDisplayDate(item.reading_date)}
                            </div>
                          </div>
                          <span className={`badge badge-${status.tone}`}>
                            {status.label}
                          </span>
                        </div>
                        <div className="reading-value-cell">
                          {item.glucose_value} mg/dL
                        </div>
                        <div className="slot-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEditModal(item)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ color: 'var(--danger-700)' }}
                            onClick={() => setDeleteTarget(item)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </>
      )}

      <ReadingFormModal
        open={modalOpen}
        initialData={editingReading}
        defaultDate={selectedDate}
        defaultSlot={defaultSlot}
        onSave={handleSaveReading}
        onClose={() => setModalOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this reading?"
        message={
          deleteTarget
            ? `Are you sure you want to delete your ${deleteTarget.time_slot} reading (${deleteTarget.glucose_value} mg/dL) from ${formatDisplayDate(deleteTarget.reading_date)}?`
            : ''
        }
        confirmLabel="Delete reading"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </main>
  );
}
