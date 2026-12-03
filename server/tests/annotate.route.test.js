const request = require('supertest');
const app = require('../src/app');
const db = require('./db');

beforeAll(async () => {
  await db.connect();
  await db.seed();
});
afterAll(db.close);

describe('POST /api/annotate', () => {
  test('annotates text using the seeded sections', async () => {
    const res = await request(app)
      .post('/api/annotate')
      .send({ text: 'Booked u/s 302/34 IPC and Section 999 IPC; bail sought under Section 438 Cr.P.C.' });
    expect(res.status).toBe(200);
    const refs = res.body.segments.filter((s) => s.type === 'ref');
    expect(refs.map((r) => r.match?.newSection ?? null)).toEqual(['103(1)', '3(5)', null, '482']);
    expect(res.body.stats).toEqual({ refs: 4, matched: 3 });
    expect(res.body.converted).toContain('302/34 IPC [now BNS 103(1), BNS 3(5)]');
  });

  test('rejects missing, empty and oversized text with 400', async () => {
    expect((await request(app).post('/api/annotate').send({})).status).toBe(400);
    expect((await request(app).post('/api/annotate').send({ text: '' })).status).toBe(400);
    const big = await request(app).post('/api/annotate').send({ text: 'a'.repeat(20001) });
    expect(big.status).toBe(400);
    expect(big.body.details[0].message).toMatch(/20,000/);
  });

  test('rejects malformed JSON with 400', async () => {
    const res = await request(app).post('/api/annotate').set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
  });
});
