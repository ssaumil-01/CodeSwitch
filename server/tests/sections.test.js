const request = require('supertest');
const app = require('../src/app');
const Section = require('../src/models/Section');
const { readCsv } = require('../src/scripts/seed');
const db = require('./db');

beforeAll(async () => {
  await db.connect();
  await db.seed();
});
afterAll(db.close);

describe('seed data', () => {
  test('every CSV row is unverified and valid', async () => {
    const rows = readCsv();
    expect(rows.length).toBeGreaterThanOrEqual(40);
    expect(rows.every((r) => r.verified === false)).toBe(true);
    expect(await Section.countDocuments()).toBe(rows.length);
  });

  test('seeding twice does not duplicate rows (idempotent)', async () => {
    const before = await Section.countDocuments();
    await db.seed();
    expect(await Section.countDocuments()).toBe(before);
  });

  test('repealed rows have no new section; others do', () => {
    for (const r of readCsv()) {
      if (r.changeType === 'repealed') expect(r.newSection).toBeNull();
      else expect(r.newSection).toBeTruthy();
    }
  });
});

describe('GET /api/sections', () => {
  test('exact old section number', async () => {
    const res = await request(app).get('/api/sections?q=420');
    expect(res.status).toBe(200);
    expect(res.body.results[0]).toMatchObject({ oldCode: 'IPC', oldSection: '420', newSection: '318(4)' });
  });

  test('letter suffix is case-insensitive', async () => {
    const res = await request(app).get('/api/sections?q=498a');
    expect(res.body.results[0].oldSection).toBe('498A');
  });

  test('new section number, including parent number matching sub-sections', async () => {
    const exact = await request(app).get('/api/sections?q=103(1)');
    expect(exact.body.results[0].oldSection).toBe('302');
    const parent = await request(app).get('/api/sections?q=318');
    expect(parent.body.results.map((r) => r.oldSection)).toEqual(expect.arrayContaining(['415', '420']));
  });

  test('code prefix typed in the query ("IPC 302")', async () => {
    const res = await request(app).get('/api/sections?q=IPC%20302');
    expect(res.body.total).toBe(1);
    expect(res.body.results[0].newSection).toBe('103(1)');
  });

  test('keyword search', async () => {
    const res = await request(app).get('/api/sections?q=cheating');
    expect(res.body.results.map((r) => r.oldSection)).toEqual(expect.arrayContaining(['415', '420']));
  });

  test('partial keyword falls back to prefix match', async () => {
    const res = await request(app).get('/api/sections?q=murd');
    expect(res.body.results.length).toBeGreaterThan(0);
  });

  test('filters by code and changeType', async () => {
    const res = await request(app).get('/api/sections?code=ipc&changeType=repealed&limit=50');
    expect(res.body.results.length).toBeGreaterThan(0);
    expect(res.body.results.every((r) => r.oldCode === 'IPC' && r.changeType === 'repealed')).toBe(true);
  });

  test('numeric ordering and pagination', async () => {
    const res = await request(app).get('/api/sections?code=IPC&changeType=renumbered&limit=3&page=1');
    expect(res.body.results.map((r) => r.oldSection).slice(0, 3)).toEqual(['34', '96', '107']);
    expect(res.body.pages).toBeGreaterThan(1);
  });

  test('invalid query params return 400 with messages', async () => {
    const res = await request(app).get('/api/sections?changeType=banana&limit=0');
    expect(res.status).toBe(400);
    expect(res.body.details.map((d) => d.field)).toEqual(expect.arrayContaining(['changeType', 'limit']));
  });
});

describe('GET /api/sections/lookup and /:id', () => {
  test('lookup by old code and section', async () => {
    const res = await request(app).get('/api/sections/lookup/IPC/302');
    expect(res.status).toBe(200);
    expect(res.body.newSection).toBe('103(1)');
    const crpc = await request(app).get('/api/sections/lookup/crpc/438');
    expect(crpc.body).toMatchObject({ newCode: 'BNSS', newSection: '482' });
  });

  test('lookup unknown returns 404, bad code returns 400', async () => {
    expect((await request(app).get('/api/sections/lookup/IPC/9999')).status).toBe(404);
    expect((await request(app).get('/api/sections/lookup/XYZ/1')).status).toBe(400);
  });

  test('get by id, missing id 404, malformed id 404', async () => {
    const s = await Section.findOne({ oldSection: '420' });
    expect((await request(app).get(`/api/sections/${s._id}`)).body.title).toBe(s.title);
    expect((await request(app).get('/api/sections/507f1f77bcf86cd799439011')).status).toBe(404);
    expect((await request(app).get('/api/sections/not-an-id')).status).toBe(404);
  });
});
