const { body, param, query } = require('express-validator');
const validateRequest = require('../middleware/validateRequest');
const { TIME_SLOTS, MIN_GLUCOSE, MAX_GLUCOSE } = require('../utils/constants');
const { isValidDateString, isFutureDate } = require('../utils/dateUtils');

const readingBodyValidation = [
  body('reading_date')
    .trim()
    .notEmpty()
    .withMessage('Please select a reading date.')
    .custom((value) => {
      if (!isValidDateString(value)) {
        throw new Error('Please enter a valid date in YYYY-MM-DD format.');
      }
      if (isFutureDate(value)) {
        throw new Error('Date cannot be in the future.');
      }
      return true;
    }),
  body('time_slot')
    .trim()
    .notEmpty()
    .withMessage('Please select a time slot.')
    .isIn(TIME_SLOTS)
    .withMessage('Please select a valid time slot.'),
  body('glucose_value')
    .custom((value) => {
      if (value === undefined || value === null || String(value).trim() === '') {
        throw new Error('Please enter a glucose value.');
      }
      if (typeof value === 'boolean') {
        throw new Error('Value must be between 40 and 600 mg/dl.');
      }
      const strVal = String(value).trim();
      if (!/^-?\d+$/.test(strVal)) {
        throw new Error('Value must be between 40 and 600 mg/dl.');
      }
      const num = Number(strVal);
      if (!Number.isInteger(num) || num < MIN_GLUCOSE || num > MAX_GLUCOSE) {
        throw new Error('Value must be between 40 and 600 mg/dl.');
      }
      return true;
    })
    .customSanitizer((value) => Number(String(value).trim())),
  validateRequest,
];

const readingIdValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Invalid reading ID.')
    .toInt(),
  validateRequest,
];

const readingQueryValidation = [
  query('date')
    .optional({ values: 'falsy' })
    .trim()
    .custom((value) => {
      if (!isValidDateString(value)) {
        throw new Error('Filter date must be in YYYY-MM-DD format.');
      }
      return true;
    }),
  query('sortBy')
    .optional({ values: 'falsy' })
    .isIn(['date', 'slot'])
    .withMessage('sortBy must be either date or slot.'),
  query('order')
    .optional({ values: 'falsy' })
    .isIn(['asc', 'desc'])
    .withMessage('order must be either asc or desc.'),
  query('limit')
    .optional({ values: 'falsy' })
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100.')
    .toInt(),
  validateRequest,
];

module.exports = {
  readingBodyValidation,
  readingIdValidation,
  readingQueryValidation,
};
