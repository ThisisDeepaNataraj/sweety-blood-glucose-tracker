import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { getTodayDateString } from '../utils/date';
import {
  SLOT_SHORT_DESCRIPTIONS,
  TIME_SLOTS,
  validateReadingInput,
} from '../utils/glucose';
import StatusAlert from './StatusAlert';

export default function ReadingFormModal({
  open,
  initialData = null,
  defaultDate,
  defaultSlot,
  onSave,
  onClose,
}) {
  const dialogRef = useRef(null);
  const valueInputRef = useRef(null);
  const today = getTodayDateString();
  const isEditing = Boolean(initialData?.id);

  const [readingDate, setReadingDate] = useState(defaultDate || today);
  const [timeSlot, setTimeSlot] = useState(defaultSlot || TIME_SLOTS[0]);
  const [glucoseValue, setGlucoseValue] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setReadingDate(initialData?.reading_date || defaultDate || today);
      setTimeSlot(initialData?.time_slot || defaultSlot || TIME_SLOTS[0]);
      setGlucoseValue(
        initialData?.glucose_value !== undefined && initialData?.glucose_value !== null
          ? String(initialData.glucose_value)
          : ''
      );
      setFieldErrors({});
      setServerError('');
      setSubmitting(false);
    }
  }, [open, initialData, defaultDate, defaultSlot, today]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const payload = {
      reading_date: readingDate,
      time_slot: timeSlot,
      glucose_value: glucoseValue.trim(),
    };

    const errors = validateReadingInput(payload, today);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      if (errors.glucose_value) {
        valueInputRef.current?.focus();
      }
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        id: initialData?.id,
        reading_date: payload.reading_date,
        time_slot: payload.time_slot,
        glucose_value: Number(payload.glucose_value),
      });
      onClose();
    } catch (err) {
      setServerError(err.message || 'Unable to save reading.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="sweety-dialog"
      aria-labelledby="reading-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!submitting) onClose();
      }}
    >
      <div className="dialog-inner">
        <div className="dialog-header">
          <h1 id="reading-modal-title" className="dialog-title">
            {isEditing ? 'Edit Glucose Reading' : 'Log Glucose Reading'}
          </h1>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label="Close dialog"
            disabled={submitting}
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <StatusAlert variant="error" message={serverError} />

          <div className="field-group">
            <label htmlFor="modal-reading-date" className="field-label">
              Date <span aria-hidden="true">*</span>
            </label>
            <input
              id="modal-reading-date"
              name="reading_date"
              type="date"
              max={today}
              value={readingDate}
              className={`field-input ${fieldErrors.reading_date ? 'is-invalid' : ''}`}
              aria-invalid={fieldErrors.reading_date ? 'true' : 'false'}
              aria-describedby={fieldErrors.reading_date ? 'modal-date-error' : undefined}
              onChange={(e) => {
                setReadingDate(e.target.value);
                setFieldErrors((prev) => ({ ...prev, reading_date: '' }));
              }}
              required
            />
            {fieldErrors.reading_date && (
              <span id="modal-date-error" className="field-error">
                {fieldErrors.reading_date}
              </span>
            )}
          </div>

          <fieldset className="slot-fieldset">
            <legend>
              Time slot <span aria-hidden="true">*</span>
            </legend>
            <div className="slot-radio-grid">
              {TIME_SLOTS.map((slot) => {
                const inputId = `slot-${slot.replace(/[^a-z0-9]/gi, '-').toLowerCase()}`;
                return (
                  <div className="slot-radio-option" key={slot}>
                    <input
                      id={inputId}
                      type="radio"
                      name="time_slot"
                      value={slot}
                      checked={timeSlot === slot}
                      onChange={(e) => {
                        setTimeSlot(e.target.value);
                        setFieldErrors((prev) => ({ ...prev, time_slot: '' }));
                      }}
                      className="visually-hidden slot-radio-input"
                    />
                    <label htmlFor={inputId} className="slot-radio-label">
                      <span className="slot-radio-title">{slot}</span>
                      <span className="slot-radio-sub">
                        {SLOT_SHORT_DESCRIPTIONS[slot]}
                      </span>
                    </label>
                  </div>
                );
              })}
            </div>
            {fieldErrors.time_slot && (
              <span className="field-error" style={{ marginBlockStart: '0.35rem' }}>
                {fieldErrors.time_slot}
              </span>
            )}
          </fieldset>

          <div className="field-group">
            <label htmlFor="modal-glucose-value" className="field-label">
              Glucose value (mg/dL) <span aria-hidden="true">*</span>
            </label>
            <span id="modal-glucose-hint" className="field-hint">
              Whole number from 40 through 600 mg/dL
            </span>
            <input
              ref={valueInputRef}
              id="modal-glucose-value"
              name="glucose_value"
              type="text"
              inputMode="numeric"
              autoFocus
              placeholder="e.g. 112"
              value={glucoseValue}
              className={`field-input ${fieldErrors.glucose_value ? 'is-invalid' : ''}`}
              aria-invalid={fieldErrors.glucose_value ? 'true' : 'false'}
              aria-describedby={
                fieldErrors.glucose_value
                  ? 'modal-glucose-hint modal-glucose-error'
                  : 'modal-glucose-hint'
              }
              onChange={(e) => {
                setGlucoseValue(e.target.value);
                setFieldErrors((prev) => ({ ...prev, glucose_value: '' }));
              }}
              required
            />
            {fieldErrors.glucose_value && (
              <span id="modal-glucose-error" className="field-error">
                {fieldErrors.glucose_value}
              </span>
            )}
          </div>

          <div className="dialog-footer">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={submitting}
              onClick={onClose}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting && <span className="spinner" aria-hidden="true" />}
              {submitting
                ? 'Saving...'
                : isEditing
                  ? 'Save changes'
                  : 'Save reading'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
