import { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, RotateCcw, Trash2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import { formatDisplayDate, getTodayDateString } from '../utils/date';
import {
  SLOT_SHORT_DESCRIPTIONS,
  TIME_SLOTS,
  getGlucoseStatus,
  validateReadingInput,
} from '../utils/glucose';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import ReadingFormModal from '../components/ReadingFormModal';
import StatusAlert from '../components/StatusAlert';

export default function ReadingsPage() {
  const today = getTodayDateString();

  // Inline Add Reading Form State
  const [formDate, setFormDate] = useState(today);
  const [formSlot, setFormSlot] = useState(TIME_SLOTS[0]);
  const [formValue, setFormValue] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [formServerError, setFormServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // List & Filter State
  const [readings, setReadings] = useState([]);
  const [filterDate, setFilterDate] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [order, setOrder] = useState('desc');
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Edit / Delete Modals
  const [editingReading, setEditingReading] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchReadings = useCallback(async () => {
    setLoading(true);
    setListError('');
    try {
      const params = { sortBy, order };
      if (filterDate) params.date = filterDate;
      const res = await api.get('/readings', { params });
      setReadings(res.data.readings);
    } catch (err) {
      setListError(getApiErrorMessage(err, 'Unable to load readings.'));
    } finally {
      setLoading(false);
    }
  }, [filterDate, sortBy, order]);

  useEffect(() => {
    fetchReadings();
  }, [fetchReadings]);

  const handleInlineAdd = async (e) => {
    e.preventDefault();
    setFormServerError('');
    setFeedback('');

    const payload = {
      reading_date: formDate,
      time_slot: formSlot,
      glucose_value: formValue.trim(),
    };

    const errors = validateReadingInput(payload, today);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/readings', {
        reading_date: payload.reading_date,
        time_slot: payload.time_slot,
        glucose_value: Number(payload.glucose_value),
      });
      setFormValue('');
      setFormErrors({});
      setFeedback('Reading saved successfully.');
      await fetchReadings();
    } catch (err) {
      setFormServerError(getApiErrorMessage(err, 'Unable to save reading.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (payload) => {
    try {
      await api.put(`/readings/${payload.id}`, {
        reading_date: payload.reading_date,
        time_slot: payload.time_slot,
        glucose_value: payload.glucose_value,
      });
      setFeedback('Reading updated successfully.');
      await fetchReadings();
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to update reading.'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/readings/${deleteTarget.id}`);
      setDeleteTarget(null);
      setFeedback('Reading deleted successfully.');
      await fetchReadings();
    } catch (err) {
      setListError(getApiErrorMessage(err, 'Failed to delete reading.'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="main-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Glucose Readings</h1>
          <p className="page-subtitle">
            Log new readings, filter by date, and manage your reading history.
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Add Reading Card */}
        <section className="card" aria-labelledby="add-reading-heading">
          <h2 id="add-reading-heading" className="section-heading">
            Add a New Reading
          </h2>

          <form className="form-stack" onSubmit={handleInlineAdd} noValidate>
            <StatusAlert variant="error" message={formServerError} />
            <StatusAlert variant="success" message={feedback} />

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '1rem',
              }}
            >
              <div className="field-group">
                <label htmlFor="add-reading-date" className="field-label">
                  Date <span aria-hidden="true">*</span>
                </label>
                <input
                  id="add-reading-date"
                  name="reading_date"
                  type="date"
                  max={today}
                  value={formDate}
                  className={`field-input ${formErrors.reading_date ? 'is-invalid' : ''}`}
                  aria-invalid={formErrors.reading_date ? 'true' : 'false'}
                  onChange={(e) => {
                    setFormDate(e.target.value);
                    setFormErrors((prev) => ({ ...prev, reading_date: '' }));
                    setFormServerError('');
                  }}
                  required
                />
                {formErrors.reading_date && (
                  <span className="field-error">{formErrors.reading_date}</span>
                )}
              </div>

              <div className="field-group">
                <label htmlFor="add-glucose-value" className="field-label">
                  Glucose value (mg/dL) <span aria-hidden="true">*</span>
                </label>
                <input
                  id="add-glucose-value"
                  name="glucose_value"
                  type="text"
                  inputMode="numeric"
                  placeholder="40 - 600 mg/dL"
                  value={formValue}
                  className={`field-input ${formErrors.glucose_value ? 'is-invalid' : ''}`}
                  aria-invalid={formErrors.glucose_value ? 'true' : 'false'}
                  onChange={(e) => {
                    setFormValue(e.target.value);
                    setFormErrors((prev) => ({ ...prev, glucose_value: '' }));
                    setFormServerError('');
                  }}
                  required
                />
                {formErrors.glucose_value && (
                  <span className="field-error">{formErrors.glucose_value}</span>
                )}
              </div>
            </div>

            <fieldset className="slot-fieldset">
              <legend>
                Time slot <span aria-hidden="true">*</span>
              </legend>
              <div
                className="slot-radio-grid"
                style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}
              >
                {TIME_SLOTS.map((slot) => {
                  const id = `inline-slot-${slot.replace(/[^a-z0-9]/gi, '-').toLowerCase()}`;
                  return (
                    <div className="slot-radio-option" key={slot}>
                      <input
                        id={id}
                        type="radio"
                        name="inline_time_slot"
                        value={slot}
                        checked={formSlot === slot}
                        onChange={(e) => {
                          setFormSlot(e.target.value);
                          setFormErrors((prev) => ({ ...prev, time_slot: '' }));
                          setFormServerError('');
                        }}
                        className="visually-hidden slot-radio-input"
                      />
                      <label htmlFor={id} className="slot-radio-label">
                        <span className="slot-radio-title">{slot}</span>
                        <span className="slot-radio-sub">
                          {SLOT_SHORT_DESCRIPTIONS[slot]}
                        </span>
                      </label>
                    </div>
                  );
                })}
              </div>
              {formErrors.time_slot && (
                <span className="field-error">{formErrors.time_slot}</span>
              )}
            </fieldset>

            <div>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? (
                  <span className="spinner" aria-hidden="true" />
                ) : (
                  <Plus size={18} aria-hidden="true" />
                )}
                {submitting ? 'Saving reading...' : 'Add reading'}
              </button>
            </div>
          </form>
        </section>

        {/* Reading History & Filters */}
        <section className="card" aria-labelledby="history-heading">
          <div className="filter-bar">
            <div>
              <h2 id="history-heading" className="section-heading" style={{ margin: 0 }}>
                Reading History
              </h2>
              <p className="slot-desc" style={{ marginBlockStart: '0.2rem' }}>
                {readings.length} reading{readings.length === 1 ? '' : 's'} shown
              </p>
            </div>

            <div className="filter-controls">
              <div className="field-group" style={{ gap: '0.25rem' }}>
                <label htmlFor="filter-date" className="field-label">
                  Filter by date
                </label>
                <input
                  id="filter-date"
                  type="date"
                  max={today}
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="field-input"
                  style={{ minBlockSize: '42px' }}
                />
              </div>

              <div className="field-group" style={{ gap: '0.25rem' }}>
                <label htmlFor="sort-by" className="field-label">
                  Sort by
                </label>
                <select
                  id="sort-by"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="field-select"
                  style={{ minBlockSize: '42px' }}
                >
                  <option value="date">Date</option>
                  <option value="slot">Time slot</option>
                </select>
              </div>

              <div className="field-group" style={{ gap: '0.25rem' }}>
                <label htmlFor="sort-order" className="field-label">
                  Order
                </label>
                <select
                  id="sort-order"
                  value={order}
                  onChange={(e) => setOrder(e.target.value)}
                  className="field-select"
                  style={{ minBlockSize: '42px' }}
                >
                  <option value="desc">
                    {sortBy === 'date' ? 'Newest first' : 'Evening to Morning'}
                  </option>
                  <option value="asc">
                    {sortBy === 'date' ? 'Oldest first' : 'Morning to Evening'}
                  </option>
                </select>
              </div>

              {filterDate && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ minBlockSize: '42px' }}
                  onClick={() => setFilterDate('')}
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  Clear filter
                </button>
              )}
            </div>
          </div>

          <StatusAlert variant="error" message={listError} />

          {loading ? (
            <LoadingSpinner label="Loading reading history..." />
          ) : readings.length === 0 ? (
            <EmptyState
              title={filterDate ? 'No readings for this date' : 'No readings recorded yet'}
              description={
                filterDate
                  ? `No blood glucose readings were found on ${formatDisplayDate(filterDate)}.`
                  : 'Use the form above to add your first reading.'
              }
              action={
                filterDate && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setFilterDate('')}
                  >
                    Show all dates
                  </button>
                )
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
                    {readings.map((item) => {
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
                                onClick={() => setEditingReading(item)}
                              >
                                <Edit3 size={14} aria-hidden="true" />
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ color: 'var(--danger-700)' }}
                                onClick={() => setDeleteTarget(item)}
                              >
                                <Trash2 size={14} aria-hidden="true" />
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
                {readings.map((item) => {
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
                          onClick={() => setEditingReading(item)}
                        >
                          <Edit3 size={14} aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--danger-700)' }}
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 size={14} aria-hidden="true" />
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
      </div>

      <ReadingFormModal
        open={Boolean(editingReading)}
        initialData={editingReading}
        onSave={handleSaveEdit}
        onClose={() => setEditingReading(null)}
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
