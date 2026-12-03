const reportService = require('../services/reportService');
const { getTodayDateString } = require('../utils/dateUtils');

async function getDailyReport(req, res, next) {
  try {
    const date = req.query.date || getTodayDateString();
    const report = await reportService.getDailyReport(req.user.id, date);
    return res.status(200).json({ report });
  } catch (err) {
    return next(err);
  }
}

async function getMonthToDateReport(req, res, next) {
  try {
    const date = req.query.date || getTodayDateString();
    const report = await reportService.getMonthToDateReport(req.user.id, date);
    return res.status(200).json({ report });
  } catch (err) {
    return next(err);
  }
}

async function getPreviousMonthReport(req, res, next) {
  try {
    const date = req.query.date || getTodayDateString();
    const report = await reportService.getPreviousMonthReport(req.user.id, date);
    return res.status(200).json({ report });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthReport,
};
