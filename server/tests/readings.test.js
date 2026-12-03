const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/config/db');
const { getTodayDateString, subtractDays } = require('../src/utils/dateUtils');

async function createAuthenticatedAgent(name, email) {
  const agent = request.agent(app);
  await agent.post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  return agent;
}

describe('Glucose Readings API', () => {
  const today = getTodayDateString();
  const yesterday = subtractDays(today, 1);

  beforeEach(async () => {
    await pool.query('TRUNCATE TABLE glucose_readings, users RESTART IDENTITY CASCADE');
  });

  test('creates valid readings including boundary values 40 and 600', async () => {
    const agent = await createAuthenticatedAgent('User One', 'u1@example.com');

    const res1 = await agent.post('/api/readings').send({
      reading_date: today,
      time_slot: 'Morning (fasting)',
      glucose_value: 40,
    });
    expect(res1.status).toBe(201);
    expect(res1.body.reading.glucose_value).toBe(40);
    expect(res1.body.reading.reading_date).toBe(today);

    const res2 = await agent.post('/api/readings').send({
      reading_date: today,
      time_slot: 'After dinner',
      glucose_value: 600,
    });
    expect(res2.status).toBe(201);
    expect(res2.body.reading.glucose_value).toBe(600);
  });

  test('validates missing, below 40, above 600, and decimal glucose values', async () => {
    const agent = await createAuthenticatedAgent('User One', 'u1@example.com');

    const missingRes = await agent.post('/api/readings').send({
      reading_date: today,
      time_slot: 'Morning (fasting)',
      glucose_value: '',
    });
    expect(missingRes.status).toBe(400);
    expect(missingRes.body.message).toBe('Please enter a glucose value.');

    const lowRes = await agent.post('/api/readings').send({
      reading_date: today,
      time_slot: 'Morning (fasting)',
      glucose_value: 39,
    });
    expect(lowRes.status).toBe(400);
    expect(lowRes.body.message).toBe('Value must be between 40 and 600 mg/dl.');

    const highRes = await agent.post('/api/readings').send({
      reading_date: today,
      time_slot: 'Morning (fasting)',
      glucose_value: 601,
    });
    expect(highRes.status).toBe(400);
    expect(highRes.body.message).toBe('Value must be between 40 and 600 mg/dl.');

    const decimalRes = await agent.post('/api/readings').send({
      reading_date: today,
      time_slot: 'Morning (fasting)',
      glucose_value: 120.5,
    });
    expect(decimalRes.status).toBe(400);
    expect(decimalRes.body.message).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('rejects future dates', async () => {
    const agent = await createAuthenticatedAgent('User One', 'u1@example.com');
    const tomorrow = subtractDays(today, -1);

    const res = await agent.post('/api/readings').send({
      reading_date: tomorrow,
      time_slot: 'Morning (fasting)',
      glucose_value: 105,
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Date cannot be in the future.');
  });

  test('rejects duplicate slot on the same date', async () => {
    const agent = await createAuthenticatedAgent('User One', 'u1@example.com');

    await agent.post('/api/readings').send({
      reading_date: today,
      time_slot: 'After lunch',
      glucose_value: 135,
    });

    const dupRes = await agent.post('/api/readings').send({
      reading_date: today,
      time_slot: 'After lunch',
      glucose_value: 142,
    });

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.message).toBe(
      'You already have an After lunch reading for this date.'
    );
  });

  test('rejects a fifth reading in the same day and guards against concurrent inserts', async () => {
    const agent = await createAuthenticatedAgent('User One', 'u1@example.com');

    const slots = [
      'Morning (fasting)',
      'After breakfast',
      'After lunch',
      'After dinner',
    ];

    for (const slot of slots) {
      const res = await agent.post('/api/readings').send({
        reading_date: yesterday,
        time_slot: slot,
        glucose_value: 115,
      });
      expect(res.status).toBe(201);
    }

    const fifthRes = await agent.post('/api/readings').send({
      reading_date: yesterday,
      time_slot: 'After dinner',
      glucose_value: 120,
    });
    expect(fifthRes.status).toBe(409);
    expect(fifthRes.body.message).toBe('You can add only 4 readings per day.');

    // Concurrent race test: fire two simultaneous requests for same slot on today
    const [r1, r2] = await Promise.all([
      agent.post('/api/readings').send({
        reading_date: today,
        time_slot: 'Morning (fasting)',
        glucose_value: 95,
      }),
      agent.post('/api/readings').send({
        reading_date: today,
        time_slot: 'Morning (fasting)',
        glucose_value: 99,
      }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 409]);
  });

  test('enforces reading ownership protection across users', async () => {
    const ownerAgent = await createAuthenticatedAgent('Owner', 'owner@example.com');
    const otherAgent = await createAuthenticatedAgent('Other', 'other@example.com');

    const created = await ownerAgent.post('/api/readings').send({
      reading_date: today,
      time_slot: 'Morning (fasting)',
      glucose_value: 96,
    });
    const readingId = created.body.reading.id;

    const otherList = await otherAgent.get('/api/readings');
    expect(otherList.status).toBe(200);
    expect(otherList.body.readings).toHaveLength(0);

    const otherUpdate = await otherAgent.put(`/api/readings/${readingId}`).send({
      reading_date: today,
      time_slot: 'Morning (fasting)',
      glucose_value: 110,
    });
    expect(otherUpdate.status).toBe(403);

    const otherDelete = await otherAgent.delete(`/api/readings/${readingId}`);
    expect(otherDelete.status).toBe(403);
  });

  test('updates, filters, sorts, and deletes readings', async () => {
    const agent = await createAuthenticatedAgent('User One', 'u1@example.com');

    const c1 = await agent.post('/api/readings').send({
      reading_date: today,
      time_slot: 'After dinner',
      glucose_value: 130,
    });
    await agent.post('/api/readings').send({
      reading_date: today,
      time_slot: 'Morning (fasting)',
      glucose_value: 92,
    });
    await agent.post('/api/readings').send({
      reading_date: yesterday,
      time_slot: 'After lunch',
      glucose_value: 140,
    });

    const filtered = await agent.get(`/api/readings?date=${today}&sortBy=slot&order=asc`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.readings.map((r) => r.time_slot)).toEqual([
      'Morning (fasting)',
      'After dinner',
    ]);

    const readingId = c1.body.reading.id;
    const updated = await agent.put(`/api/readings/${readingId}`).send({
      reading_date: today,
      time_slot: 'After lunch',
      glucose_value: 155,
    });
    expect(updated.status).toBe(200);
    expect(updated.body.reading.time_slot).toBe('After lunch');
    expect(updated.body.reading.glucose_value).toBe(155);

    const deleted = await agent.delete(`/api/readings/${readingId}`);
    expect(deleted.status).toBe(200);

    const afterDelete = await agent.get(`/api/readings?date=${today}`);
    expect(afterDelete.body.readings).toHaveLength(1);
  });

  test('allows same slot on different dates and editing value without false duplicate error', async () => {
    const agent = await createAuthenticatedAgent('User One', 'u1@example.com');

    const day1 = await agent.post('/api/readings').send({
      reading_date: today,
      time_slot: 'Morning (fasting)',
      glucose_value: 95,
    });
    expect(day1.status).toBe(201);

    const day2 = await agent.post('/api/readings').send({
      reading_date: yesterday,
      time_slot: 'Morning (fasting)',
      glucose_value: 102,
    });
    expect(day2.status).toBe(201);

    // Editing glucose_value on the same date & slot must succeed cleanly
    const sameSlotEdit = await agent.put(`/api/readings/${day1.body.reading.id}`).send({
      reading_date: today,
      time_slot: 'Morning (fasting)',
      glucose_value: 98,
    });
    expect(sameSlotEdit.status).toBe(200);
    expect(sameSlotEdit.body.reading.glucose_value).toBe(98);

    // Moving day1 onto day2's occupied slot must be rejected
    const conflictEdit = await agent.put(`/api/readings/${day1.body.reading.id}`).send({
      reading_date: yesterday,
      time_slot: 'Morning (fasting)',
      glucose_value: 98,
    });
    expect(conflictEdit.status).toBe(409);
  });

  test('enforces PostgreSQL table-level CHECK and UNIQUE constraints directly', async () => {
    const agent = await createAuthenticatedAgent('Constraint User', 'constraints@example.com');
    const me = await agent.get('/api/auth/me');
    const userId = me.body.user.id;

    await expect(
      pool.query(
        `INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_value)
         VALUES ($1, $2::date, 'Morning (fasting)', 39)`,
        [userId, today]
      )
    ).rejects.toThrow();

    await expect(
      pool.query(
        `INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_value)
         VALUES ($1, $2::date, 'Invalid Slot', 100)`,
        [userId, today]
      )
    ).rejects.toThrow();

    await pool.query(
      `INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_value)
       VALUES ($1, $2::date, 'After lunch', 120)`,
      [userId, today]
    );

    await expect(
      pool.query(
        `INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_value)
         VALUES ($1, $2::date, 'After lunch', 130)`,
        [userId, today]
      )
    ).rejects.toThrow();
  });
});
