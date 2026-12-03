const bcrypt = require('bcrypt');
const { pool, withTransaction } = require('../config/db');
const { runMigrations } = require('./migrate');
const {
  getTodayDateString,
  subtractDays,
  getPreviousMonthBounds,
} = require('../utils/dateUtils');

const DEMO_USER = {
  name: 'Alex Rivera',
  email: 'demo@sweety.health',
  password: 'DemoUser123!',
};

async function seedDatabase() {
  await runMigrations(pool);

  const today = getTodayDateString();
  const yesterday = subtractDays(today, 1);
  const twoDaysAgo = subtractDays(today, 2);
  const prevMonth = getPreviousMonthBounds(today);
  const prevMonthDay1 = prevMonth.startDate;
  const prevMonthMid = subtractDays(prevMonth.endDate, 10);
  const prevMonthEnd = prevMonth.endDate;

  const sampleReadings = [
    // Today (3 of 4 slots so user can test adding the 4th slot on Dashboard)
    { date: today, slot: 'Morning (fasting)', value: 94 },
    { date: today, slot: 'After breakfast', value: 132 },
    { date: today, slot: 'After lunch', value: 126 },

    // Yesterday (all 4 slots)
    { date: yesterday, slot: 'Morning (fasting)', value: 91 },
    { date: yesterday, slot: 'After breakfast', value: 138 },
    { date: yesterday, slot: 'After lunch', value: 145 },
    { date: yesterday, slot: 'After dinner', value: 118 },

    // Two days ago (only if in same month or still valid past date)
    { date: twoDaysAgo, slot: 'Morning (fasting)', value: 88 },
    { date: twoDaysAgo, slot: 'After lunch', value: 134 },
    { date: twoDaysAgo, slot: 'After dinner', value: 112 },

    // Previous calendar month samples covering all 4 time slots
    { date: prevMonthDay1, slot: 'Morning (fasting)', value: 98 },
    { date: prevMonthDay1, slot: 'After breakfast', value: 152 },
    { date: prevMonthMid, slot: 'After lunch', value: 164 },
    { date: prevMonthMid, slot: 'After dinner', value: 129 },
    { date: prevMonthEnd, slot: 'Morning (fasting)', value: 89 },
    { date: prevMonthEnd, slot: 'After dinner', value: 121 },
  ];

  const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);

  await withTransaction(async (client) => {
    const userResult = await client.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE
       SET name = EXCLUDED.name,
           password_hash = EXCLUDED.password_hash,
           updated_at = NOW()
       RETURNING id, email`,
      [DEMO_USER.name, DEMO_USER.email.toLowerCase(), passwordHash]
    );

    const userId = userResult.rows[0].id;

    let insertedCount = 0;
    for (const item of sampleReadings) {
      const res = await client.query(
        `INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_value)
         VALUES ($1, $2::date, $3, $4)
         ON CONFLICT (user_id, reading_date, time_slot) DO NOTHING`,
        [userId, item.date, item.slot, item.value]
      );
      insertedCount += res.rowCount;
    }

    console.log(
      `Seed completed for demo user (${userResult.rows[0].email}). Added ${insertedCount} new reading(s).`
    );
  });
}

if (require.main === module) {
  seedDatabase()
    .then(async () => {
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Seed failed:', err.message);
      await pool.end();
      process.exit(1);
    });
}

module.exports = { seedDatabase, DEMO_USER };
