const request = require('supertest');
const app = require('../src/app');
const db = require('./db');

beforeAll(db.connect);
afterAll(db.close);

test('login/register are limited to 10 requests per 15 minutes per IP', async () => {
  const attempt = () => request(app).post('/api/auth/login').send({ email: 'x@example.com', password: 'whatever1' });
  for (let i = 0; i < 10; i += 1) expect((await attempt()).status).toBe(401);
  const blocked = await attempt();
  expect(blocked.status).toBe(429);
  expect(blocked.body.error).toMatch(/Too many attempts/);
});
