export const TIME_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

export const SLOT_SHORT_DESCRIPTIONS = {
  'Morning (fasting)': 'Before first meal',
  'After breakfast': 'Post-breakfast check',
  'After lunch': 'Post-lunch check',
  'After dinner': 'Evening / post-dinner',
};

/**
 * Returns a calm informational status badge for a glucose reading.
 * Uses non-color text labels alongside subtle tones for accessibility.
 */
export function getGlucoseStatus(value) {
  const num = Number(value);
  if (Number.isNaN(num)) {
    return { label: 'Recorded', tone: 'neutral' };
  }
  if (num < 70) {
    return { label: 'Low (<70)', tone: 'low' };
  }
  if (num <= 140) {
    return { label: 'In range', tone: 'normal' };
  }
  if (num <= 180) {
    return { label: 'Moderate', tone: 'moderate' };
  }
  return { label: 'Elevated (>180)', tone: 'high' };
}

export function validateReadingInput({ reading_date, time_slot, glucose_value }, todayStr) {
  const errors = {};

  if (!reading_date) {
    errors.reading_date = 'Please select a reading date.';
  } else if (todayStr && reading_date > todayStr) {
    errors.reading_date = 'Date cannot be in the future.';
  }

  if (!time_slot || !TIME_SLOTS.includes(time_slot)) {
    errors.time_slot = 'Please select a time slot.';
  }

  const raw = glucose_value === undefined || glucose_value === null ? '' : String(glucose_value).trim();
  if (raw === '') {
    errors.glucose_value = 'Please enter a glucose value.';
  } else if (!/^-?\d+$/.test(raw)) {
    errors.glucose_value = 'Value must be between 40 and 600 mg/dl.';
  } else {
    const num = Number(raw);
    if (!Number.isInteger(num) || num < 40 || num > 600) {
      errors.glucose_value = 'Value must be between 40 and 600 mg/dl.';
    }
  }

  return errors;
}
