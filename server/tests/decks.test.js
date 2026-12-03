process.env.AUTH_RATE_LIMIT = '1000';
const request = require('supertest');
const app = require('../src/app');
const Section = require('../src/models/Section');
const Deck = require('../src/models/Deck');
const db = require('./db');

let alice; // auth header for user A
let bob; // auth header for user B
let s420;
let s302;

async function signup(name) {
  const res = await request(app).post('/api/auth/register').send({ name, email: `${name}@example.com`, password: 'password123' });
  return { Authorization: `Bearer ${res.body.token}` };
}

beforeAll(async () => {
  await db.connect();
  await db.seed();
  alice = await signup('alice');
  bob = await signup('bob');
  s420 = (await Section.findOne({ oldSection: '420' }))._id.toString();
  s302 = (await Section.findOne({ oldSection: '302' }))._id.toString();
});
afterAll(db.close);

const createDeck = (auth, name = 'Offences against property') =>
  request(app).post('/api/decks').set(auth).send({ name });

describe('auth is required', () => {
  test('all deck routes return 401 without a token', async () => {
    expect((await request(app).get('/api/decks')).status).toBe(401);
    expect((await request(app).post('/api/decks').send({ name: 'x' })).status).toBe(401);
  });
});

describe('deck CRUD', () => {
  test('create, list, get, rename, delete', async () => {
    const created = await createDeck(alice);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ name: 'Offences against property', cardCount: 0, dueCount: 0 });
    const id = created.body._id;

    expect((await request(app).get('/api/decks').set(alice)).body.map((d) => d._id)).toContain(id);
    expect((await request(app).get(`/api/decks/${id}`).set(alice)).body.cards).toEqual([]);

    const renamed = await request(app).patch(`/api/decks/${id}`).set(alice).send({ name: '  Property crimes  ' });
    expect(renamed.body.name).toBe('Property crimes');

    expect((await request(app).delete(`/api/decks/${id}`).set(alice)).status).toBe(204);
    expect((await request(app).get(`/api/decks/${id}`).set(alice)).status).toBe(404);
  });

  test('validation errors return 400', async () => {
    expect((await createDeck(alice, '')).status).toBe(400);
    expect((await createDeck(alice, 'x'.repeat(61))).status).toBe(400);
    const { body } = await createDeck(alice);
    expect((await request(app).patch(`/api/decks/${body._id}`).set(alice).send({})).status).toBe(400);
  });

  test('malformed deck id returns 404', async () => {
    expect((await request(app).get('/api/decks/not-an-id').set(alice)).status).toBe(404);
  });
});

describe('ownership: other users get 404, never 403', () => {
  test('bob cannot see, rename, delete or modify alice’s deck', async () => {
    const { body } = await createDeck(alice, 'Private');
    const id = body._id;
    expect((await request(app).get('/api/decks').set(bob)).body.map((d) => d._id)).not.toContain(id);
    expect((await request(app).get(`/api/decks/${id}`).set(bob)).status).toBe(404);
    expect((await request(app).patch(`/api/decks/${id}`).set(bob).send({ name: 'Hacked' })).status).toBe(404);
    expect((await request(app).delete(`/api/decks/${id}`).set(bob)).status).toBe(404);
    expect((await request(app).post(`/api/decks/${id}/cards`).set(bob).send({ sectionId: s420 })).status).toBe(404);
    expect((await request(app).get(`/api/decks/${id}/due`).set(bob)).status).toBe(404);
    expect((await request(app).post(`/api/decks/${id}/review`).set(bob).send({ sectionId: s420, correct: true })).status).toBe(404);
    expect((await Deck.findById(id)).name).toBe('Private');
  });
});

describe('cards', () => {
  let id;
  beforeAll(async () => {
    id = (await createDeck(alice, 'Cards')).body._id;
  });

  test('add cards, no duplicates, unknown section 404, bad id 400', async () => {
    const add = (sectionId) => request(app).post(`/api/decks/${id}/cards`).set(alice).send({ sectionId });
    const first = await add(s420);
    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({ cardCount: 1, dueCount: 1 });
    expect((await add(s302)).body.cardCount).toBe(2);
    expect((await add(s420)).status).toBe(409);
    expect((await add('507f1f77bcf86cd799439011')).status).toBe(404);
    expect((await add('nope')).status).toBe(400);
  });

  test('GET deck returns cards with their sections', async () => {
    const { body } = await request(app).get(`/api/decks/${id}`).set(alice);
    expect(body.cards.map((c) => c.section.oldSection).sort()).toEqual(['302', '420']);
    expect(body.cards[0].box).toBe(1);
  });

  test('remove a card; removing again is 404', async () => {
    const res = await request(app).delete(`/api/decks/${id}/cards/${s302}`).set(alice);
    expect(res.body.cardCount).toBe(1);
    expect((await request(app).delete(`/api/decks/${id}/cards/${s302}`).set(alice)).status).toBe(404);
  });
});

describe('due cards and Leitner review', () => {
  test('review moves boxes and changes what is due', async () => {
    const id = (await createDeck(alice, 'Review')).body._id;
    await request(app).post(`/api/decks/${id}/cards`).set(alice).send({ sectionId: s420 });
    await request(app).post(`/api/decks/${id}/cards`).set(alice).send({ sectionId: s302 });
    expect((await request(app).get(`/api/decks/${id}/due`).set(alice)).body.cards).toHaveLength(2);

    const right = await request(app).post(`/api/decks/${id}/review`).set(alice).send({ sectionId: s420, correct: true });
    expect(right.body.box).toBe(2);
    expect(new Date(right.body.nextReviewAt).getTime()).toBeGreaterThan(Date.now() + 1.9 * 86400000);

    const wrong = await request(app).post(`/api/decks/${id}/review`).set(alice).send({ sectionId: s302, correct: false });
    expect(wrong.body.box).toBe(1);

    // Both were reviewed, so neither is due right now.
    const due = await request(app).get(`/api/decks/${id}/due`).set(alice);
    expect(due.body.cards).toHaveLength(0);

    // Pretend time passed: make the 302 card due again and check it shows up.
    await Deck.updateOne({ _id: id, 'cards.sectionId': s302 }, { $set: { 'cards.$.nextReviewAt': new Date(Date.now() - 1000) } });
    const later = await request(app).get(`/api/decks/${id}/due`).set(alice);
    expect(later.body.cards.map((c) => c.section.oldSection)).toEqual(['302']);
  });

  test('review validation and missing card', async () => {
    const id = (await createDeck(alice, 'Review 2')).body._id;
    expect((await request(app).post(`/api/decks/${id}/review`).set(alice).send({ sectionId: s420 })).status).toBe(400);
    expect((await request(app).post(`/api/decks/${id}/review`).set(alice).send({ sectionId: s420, correct: 'yes' })).status).toBe(400);
    expect((await request(app).post(`/api/decks/${id}/review`).set(alice).send({ sectionId: s420, correct: true })).status).toBe(404);
  });
});
