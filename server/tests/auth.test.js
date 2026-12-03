process.env.AUTH_RATE_LIMIT = '1000'; // the limiter itself is tested in rateLimit.test.js
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const User = require('../src/models/User');
const db = require('./db');

beforeAll(db.connect);
afterAll(db.close);

const alice = { name: 'Alice', email: 'Alice@Example.com', password: 'correct-horse' };

describe('POST /api/auth/register', () => {
  test('creates a user, hashes the password and returns a token', async () => {
    const res = await request(app).post('/api/auth/register').send(alice);
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ name: 'Alice', email: 'alice@example.com' });
    expect(res.body.user.passwordHash).toBeUndefined();

    const stored = await User.findOne({ email: 'alice@example.com' });
    expect(stored.passwordHash).not.toBe(alice.password);
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$10\$/); // bcrypt, cost 10
  });

  test('duplicate email (any case) returns 409', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...alice, email: 'ALICE@example.com' });
    expect(res.status).toBe(409);
  });

  test('invalid input returns 400 with field messages', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: '', email: 'nope', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.details.map((d) => d.field).sort()).toEqual(['email', 'name', 'password']);
  });
});

describe('POST /api/auth/login', () => {
  test('correct credentials return a token', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: alice.password });
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('alice@example.com');
  });

  test('wrong password and unknown email give the same 401', async () => {
    const wrong = await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: 'nope-nope' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'bob@example.com', password: 'nope-nope' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error).toBe(unknown.body.error);
  });
});

describe('GET /api/auth/me', () => {
  test('returns the user for a valid token', async () => {
    const { body } = await request(app).post('/api/auth/login').send({ email: alice.email, password: alice.password });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${body.token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Alice');
  });

  test('missing, malformed, forged and expired tokens return 401', async () => {
    const config = require('../src/config');
    const user = await User.findOne();
    const forged = jwt.sign({ sub: user.id }, 'wrong-secret');
    const expired = jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: -10 });
    for (const header of [undefined, 'Token abc', 'Bearer not-a-jwt', `Bearer ${forged}`, `Bearer ${expired}`]) {
      const req = request(app).get('/api/auth/me');
      if (header) req.set('Authorization', header);
      expect((await req).status).toBe(401);
    }
  });
});
