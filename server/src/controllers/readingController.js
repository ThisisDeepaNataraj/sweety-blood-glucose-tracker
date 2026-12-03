const readingService = require('../services/readingService');

async function getReadings(req, res, next) {
  try {
    const { date, sortBy, order, limit } = req.query;
    const readings = await readingService.listReadings(req.user.id, {
      date,
      sortBy,
      order,
      limit,
    });
    return res.status(200).json({ readings });
  } catch (err) {
    return next(err);
  }
}

async function createReading(req, res, next) {
  try {
    const { reading_date, time_slot, glucose_value } = req.body;
    const reading = await readingService.createReading(req.user.id, {
      reading_date,
      time_slot,
      glucose_value,
    });
    return res.status(201).json({
      message: 'Reading saved successfully.',
      reading,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateReading(req, res, next) {
  try {
    const readingId = Number(req.params.id);
    const { reading_date, time_slot, glucose_value } = req.body;
    const reading = await readingService.updateReading(req.user.id, readingId, {
      reading_date,
      time_slot,
      glucose_value,
    });
    return res.status(200).json({
      message: 'Reading updated successfully.',
      reading,
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteReading(req, res, next) {
  try {
    const readingId = Number(req.params.id);
    await readingService.deleteReading(req.user.id, readingId);
    return res.status(200).json({
      message: 'Reading deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getReadings,
  createReading,
  updateReading,
  deleteReading,
};
