const bcrypt = require('bcrypt');
const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/config/db');

describe('Authentication API', () => {
  beforeEach(async () => {
    await pool.query('TRUNCATE TABLE glucose_readings, users RESTART IDENTITY CASCADE');
  });

  test('registers a new user, hashes password in DB, sets HttpOnly cookie, and hides password_hash', async () => {
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/register').send({
      name: 'Maya Lin',
      email: 'maya@example.com',
      password: 'StrongPassword123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe('maya@example.com');
    expect(res.body.user.name).toBe('Maya Lin');
    expect(res.body.user.password_hash).toBeUndefined();
    expect(res.body.user.password).toBeUndefined();

    const setCookieHeader = res.headers['set-cookie']?.join(';') || '';
    expect(setCookieHeader).toContain('HttpOnly');

    const dbRes = await pool.query('SELECT password_hash FROM users WHERE email = $1', [
      'maya@example.com',
    ]);
    expect(dbRes.rowCount).toBe(1);
    const storedHash = dbRes.rows[0].password_hash;
    expect(storedHash).not.toBe('StrongPassword123!');
    expect(storedHash.startsWith('$2')).toBe(true);
    expect(await bcrypt.compare('StrongPassword123!', storedHash)).toBe(true);

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('maya@example.com');
  });

  test('rejects duplicate email registration (case-insensitive)', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'First User',
      email: 'duplicate@example.com',
      password: 'Password123!',
    });

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email: 'DUPLICATE@example.com',
      password: 'Password123!',
    });

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.message).toMatch(/already exists/i);
  });

  test('logs in an existing user with valid credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Sam Patel',
      email: 'sam@example.com',
      password: 'MySecretPassword9',
    });

    const agent = request.agent(app);
    const loginRes = await agent.post('/api/auth/login').send({
      email: 'sam@example.com',
      password: 'MySecretPassword9',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.email).toBe('sam@example.com');
    expect(loginRes.body.user.password_hash).toBeUndefined();

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.name).toBe('Sam Patel');
  });

  test('rejects login with incorrect password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Sam Patel',
      email: 'sam@example.com',
      password: 'MySecretPassword9',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'sam@example.com',
      password: 'WrongPassword!',
    });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password.');
  });

  test('rejects unauthorized access to private routes and clears session on logout', async () => {
    const unauthMe = await request(app).get('/api/auth/me');
    expect(unauthMe.status).toBe(401);

    const unauthReadings = await request(app).get('/api/readings');
    expect(unauthReadings.status).toBe(401);

    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      name: 'Logout Tester',
      email: 'logout@example.com',
      password: 'Password123!',
    });

    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);

    const afterLogoutMe = await agent.get('/api/auth/me');
    expect(afterLogoutMe.status).toBe(401);
  });

  test('validates registration fields (missing name, invalid email, short password)', async () => {
    const missingName = await request(app).post('/api/auth/register').send({
      name: '   ',
      email: 'valid@example.com',
      password: 'Password123!',
    });
    expect(missingName.status).toBe(400);
    expect(missingName.body.message).toMatch(/full name/i);

    const invalidEmail = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'not-an-email',
      password: 'Password123!',
    });
    expect(invalidEmail.status).toBe(400);
    expect(invalidEmail.body.message).toMatch(/valid email/i);

    const shortPassword = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'valid@example.com',
      password: 'short',
    });
    expect(shortPassword.status).toBe(400);
    expect(shortPassword.body.message).toMatch(/8 characters/i);
  });
});
