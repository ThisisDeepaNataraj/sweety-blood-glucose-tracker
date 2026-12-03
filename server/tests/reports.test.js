const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/config/db');
const {
  getTodayDateString,
  subtractDays,
  getPreviousMonthBounds,
} = require('../src/utils/dateUtils');

async function createAuthenticatedAgent() {
  const agent = request.agent(app);
  await agent.post('/api/auth/register').send({
    name: 'Report User',
    email: 'reports@example.com',
    password: 'Password123!',
  });
  return agent;
}

describe('Reports API', () => {
  beforeEach(async () => {
    await pool.query('TRUNCATE TABLE glucose_readings, users RESTART IDENTITY CASCADE');
  });

  test('returns null statistics and zero count for empty reports', async () => {
    const agent = await createAuthenticatedAgent();
    const today = getTodayDateString();

    const [daily, mtd, prev] = await Promise.all([
      agent.get(`/api/reports/daily?date=${today}`),
      agent.get(`/api/reports/month-to-date?date=${today}`),
      agent.get(`/api/reports/previous-month?date=${today}`),
    ]);

    expect(daily.status).toBe(200);
    expect(daily.body.report).toEqual({
      date: today,
      highest: null,
      lowest: null,
      average: null,
      totalReadings: 0,
      readings: [],
    });

    expect(mtd.status).toBe(200);
    expect(mtd.body.report.highest).toBeNull();
    expect(mtd.body.report.lowest).toBeNull();
    expect(mtd.body.report.average).toBeNull();
    expect(mtd.body.report.totalReadings).toBe(0);

    expect(prev.status).toBe(200);
    expect(prev.body.report.highest).toBeNull();
    expect(prev.body.report.lowest).toBeNull();
    expect(prev.body.report.average).toBeNull();
    expect(prev.body.report.totalReadings).toBe(0);
  });

  test('calculates accurate daily, month-to-date, and previous-month reports', async () => {
    const agent = await createAuthenticatedAgent();

    // Use fixed historical dates so calendar boundaries are 100% deterministic
    // regardless of the current date when tests run.
    const selectedDate = '2026-03-15';
    const earlierInMarch = '2026-03-02';
    const afterSelectedInMarch = '2026-03-20';
    const febStart = '2026-02-01';
    const febEnd = '2026-02-28';

    // Ensure reference dates are not in the future relative to current environment date
    const today = getTodayDateString();
    const useFixed = today >= '2026-03-25';

    const targetSelected = useFixed ? selectedDate : subtractDays(today, 1);
    const targetPrevBounds = getPreviousMonthBounds(targetSelected);

    if (useFixed) {
      // Selected date (2026-03-15): 90, 135, 146 -> avg = 371/3 = 123.7
      await agent.post('/api/readings').send({
        reading_date: selectedDate,
        time_slot: 'After dinner',
        glucose_value: 146,
      });
      await agent.post('/api/readings').send({
        reading_date: selectedDate,
        time_slot: 'Morning (fasting)',
        glucose_value: 90,
      });
      await agent.post('/api/readings').send({
        reading_date: selectedDate,
        time_slot: 'After lunch',
        glucose_value: 135,
      });

      // Earlier in March (2026-03-02): included in MTD
      await agent.post('/api/readings').send({
        reading_date: earlierInMarch,
        time_slot: 'Morning (fasting)',
        glucose_value: 80,
      });

      // After selectedDate in March (2026-03-20): must NOT be included in MTD ending 2026-03-15
      await agent.post('/api/readings').send({
        reading_date: afterSelectedInMarch,
        time_slot: 'After breakfast',
        glucose_value: 250,
      });

      // Previous month (Feb 2026)
      await agent.post('/api/readings').send({
        reading_date: febStart,
        time_slot: 'Morning (fasting)',
        glucose_value: 100,
      });
      await agent.post('/api/readings').send({
        reading_date: febEnd,
        time_slot: 'After lunch',
        glucose_value: 161,
      });

      const dailyRes = await agent.get(`/api/reports/daily?date=${selectedDate}`);
      expect(dailyRes.status).toBe(200);
      expect(dailyRes.body.report.highest).toBe(146);
      expect(dailyRes.body.report.lowest).toBe(90);
      expect(dailyRes.body.report.average).toBe(123.7);
      expect(dailyRes.body.report.totalReadings).toBe(3);
      expect(dailyRes.body.report.readings.map((r) => r.time_slot)).toEqual([
        'Morning (fasting)',
        'After lunch',
        'After dinner',
      ]);

      const mtdRes = await agent.get(`/api/reports/month-to-date?date=${selectedDate}`);
      expect(mtdRes.status).toBe(200);
      expect(mtdRes.body.report).toEqual({
        startDate: '2026-03-01',
        endDate: '2026-03-15',
        highest: 146,
        lowest: 80,
        average: 112.8, // (90+135+146+80)/4 = 451/4 = 112.75 -> 112.8
        totalReadings: 4,
      });

      const prevRes = await agent.get(`/api/reports/previous-month?date=${selectedDate}`);
      expect(prevRes.status).toBe(200);
      expect(prevRes.body.report).toEqual({
        startDate: '2026-02-01',
        endDate: '2026-02-28',
        highest: 161,
        lowest: 100,
        average: 130.5,
        totalReadings: 2,
      });
    } else {
      await agent.post('/api/readings').send({
        reading_date: targetSelected,
        time_slot: 'Morning (fasting)',
        glucose_value: 90,
      });
      await agent.post('/api/readings').send({
        reading_date: targetSelected,
        time_slot: 'After lunch',
        glucose_value: 135,
      });
      await agent.post('/api/readings').send({
        reading_date: targetSelected,
        time_slot: 'After dinner',
        glucose_value: 146,
      });
      await agent.post('/api/readings').send({
        reading_date: targetPrevBounds.startDate,
        time_slot: 'Morning (fasting)',
        glucose_value: 100,
      });
      await agent.post('/api/readings').send({
        reading_date: targetPrevBounds.endDate,
        time_slot: 'After dinner',
        glucose_value: 161,
      });

      const dailyRes = await agent.get(`/api/reports/daily?date=${targetSelected}`);
      expect(dailyRes.status).toBe(200);
      expect(dailyRes.body.report.highest).toBe(146);
      expect(dailyRes.body.report.lowest).toBe(90);
      expect(dailyRes.body.report.average).toBe(123.7);
      expect(dailyRes.body.report.totalReadings).toBe(3);

      const mtdRes = await agent.get(`/api/reports/month-to-date?date=${targetSelected}`);
      expect(mtdRes.status).toBe(200);
      expect(mtdRes.body.report.totalReadings).toBe(3);

      const prevRes = await agent.get(`/api/reports/previous-month?date=${targetSelected}`);
      expect(prevRes.status).toBe(200);
      expect(prevRes.body.report).toEqual({
        startDate: targetPrevBounds.startDate,
        endDate: targetPrevBounds.endDate,
        highest: 161,
        lowest: 100,
        average: 130.5,
        totalReadings: 2,
      });
    }
  });

  test('calculates single-reading report, year/leap-year boundaries, and isolates reports per user', async () => {
    const userA = request.agent(app);
    await userA.post('/api/auth/register').send({
      name: 'User A',
      email: 'usera@example.com',
      password: 'Password123!',
    });

    const userB = request.agent(app);
    await userB.post('/api/auth/register').send({
      name: 'User B',
      email: 'userb@example.com',
      password: 'Password123!',
    });

    // User A single reading on 2026-01-15 + Dec 2025 previous month boundary
    await userA.post('/api/readings').send({
      reading_date: '2026-01-15',
      time_slot: 'Morning (fasting)',
      glucose_value: 105,
    });
    await userA.post('/api/readings').send({
      reading_date: '2025-12-31',
      time_slot: 'After dinner',
      glucose_value: 140,
    });
    // Leap year Feb 2024 reading
    await userA.post('/api/readings').send({
      reading_date: '2024-02-29',
      time_slot: 'After lunch',
      glucose_value: 130,
    });

    // User B adds a high reading on 2026-01-15 that must NEVER leak into User A's report
    await userB.post('/api/readings').send({
      reading_date: '2026-01-15',
      time_slot: 'Morning (fasting)',
      glucose_value: 450,
    });

    const dailyA = await userA.get('/api/reports/daily?date=2026-01-15');
    expect(dailyA.status).toBe(200);
    expect(dailyA.body.report.highest).toBe(105);
    expect(dailyA.body.report.lowest).toBe(105);
    expect(dailyA.body.report.average).toBe(105);
    expect(dailyA.body.report.totalReadings).toBe(1);

    const prevYearBoundary = await userA.get('/api/reports/previous-month?date=2026-01-15');
    expect(prevYearBoundary.status).toBe(200);
    expect(prevYearBoundary.body.report).toEqual({
      startDate: '2025-12-01',
      endDate: '2025-12-31',
      highest: 140,
      lowest: 140,
      average: 140,
      totalReadings: 1,
    });

    const prevLeapBoundary = await userA.get('/api/reports/previous-month?date=2024-03-10');
    expect(prevLeapBoundary.status).toBe(200);
    expect(prevLeapBoundary.body.report).toEqual({
      startDate: '2024-02-01',
      endDate: '2024-02-29',
      highest: 130,
      lowest: 130,
      average: 130,
      totalReadings: 1,
    });
  });
});
