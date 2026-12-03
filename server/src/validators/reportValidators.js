const { query } = require('express-validator');
const validateRequest = require('../middleware/validateRequest');
const { isValidDateString, getTodayDateString } = require('../utils/dateUtils');

const reportQueryValidation = [
  query('date')
    .optional({ values: 'falsy' })
    .trim()
    .custom((value) => {
      if (!isValidDateString(value)) {
        throw new Error('Report date must be a valid YYYY-MM-DD date.');
      }
      return true;
    })
    .customSanitizer((value) => value || getTodayDateString()),
  validateRequest,
];

module.exports = {
  reportQueryValidation,
};
