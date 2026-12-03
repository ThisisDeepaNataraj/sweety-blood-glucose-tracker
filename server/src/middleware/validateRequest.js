const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

function validateRequest(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array({ onlyFirstError: true });
  const details = {};
  for (const err of errors) {
    if (err.path && !details[err.path]) {
      details[err.path] = err.msg;
    }
  }

  return next(new ApiError(400, errors[0].msg, details));
}

module.exports = validateRequest;
