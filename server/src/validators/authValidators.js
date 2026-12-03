const { body } = require('express-validator');
const validateRequest = require('../middleware/validateRequest');

const registerValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Please enter your full name.')
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters.'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Please enter your email address.')
    .isEmail()
    .withMessage('Please enter a valid email address.')
    .customSanitizer((value) => value.toLowerCase()),
  body('password')
    .notEmpty()
    .withMessage('Please enter a password.')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be at least 8 characters long.'),
  validateRequest,
];

const loginValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Please enter your email address.')
    .isEmail()
    .withMessage('Please enter a valid email address.')
    .customSanitizer((value) => value.toLowerCase()),
  body('password')
    .notEmpty()
    .withMessage('Please enter your password.'),
  validateRequest,
];

module.exports = {
  registerValidation,
  loginValidation,
};
