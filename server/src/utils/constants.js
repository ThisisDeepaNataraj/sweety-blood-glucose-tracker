const TIME_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

const MIN_GLUCOSE = 40;
const MAX_GLUCOSE = 600;
const MAX_DAILY_READINGS = 4;

function formatSlotDuplicateError(slot) {
  const article = /^[aeiou]/i.test(slot) ? 'an' : 'a';
  return `You already have ${article} ${slot} reading for this date.`;
}

module.exports = {
  TIME_SLOTS,
  MIN_GLUCOSE,
  MAX_GLUCOSE,
  MAX_DAILY_READINGS,
  formatSlotDuplicateError,
};
