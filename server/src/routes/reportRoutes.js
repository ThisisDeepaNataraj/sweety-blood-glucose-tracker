const express = require('express');
const reportController = require('../controllers/reportController');
const { requireAuth } = require('../middleware/auth');
const { reportQueryValidation } = require('../validators/reportValidators');

const router = express.Router();

router.use(requireAuth);

router.get('/daily', reportQueryValidation, reportController.getDailyReport);
router.get('/month-to-date', reportQueryValidation, reportController.getMonthToDateReport);
router.get('/previous-month', reportQueryValidation, reportController.getPreviousMonthReport);

module.exports = router;
