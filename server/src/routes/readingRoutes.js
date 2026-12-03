const express = require('express');
const readingController = require('../controllers/readingController');
const { requireAuth } = require('../middleware/auth');
const {
  readingBodyValidation,
  readingIdValidation,
  readingQueryValidation,
} = require('../validators/readingValidators');

const router = express.Router();

router.use(requireAuth);

router.get('/', readingQueryValidation, readingController.getReadings);
router.post('/', readingBodyValidation, readingController.createReading);
router.put('/:id', readingIdValidation, readingBodyValidation, readingController.updateReading);
router.delete('/:id', readingIdValidation, readingController.deleteReading);

module.exports = router;
