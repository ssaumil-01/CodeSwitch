const express = require('express');
const { z } = require('zod');
const mongoose = require('mongoose');
const Deck = require('../models/Deck');
const Section = require('../models/Section');
const requireAuth = require('../middleware/auth');
const httpError = require('../utils/httpError');
const { review } = require('../utils/leitner');

const router = express.Router();
router.use(requireAuth); // every deck route needs a logged-in user

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid section id');
const nameSchema = z.object({ name: z.string().trim().min(1, 'Deck name is required').max(60, 'Deck name must be at most 60 characters') });
const addCardSchema = z.object({ sectionId: objectId });
const reviewSchema = z.object({ sectionId: objectId, correct: z.boolean({ required_error: 'correct must be true or false' }) });

// Load a deck only if it belongs to the current user. Someone else's deck gets 404 (not 403)
// so we don't even reveal that it exists.
async function findOwnDeck(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(404, 'Deck not found');
  const deck = await Deck.findOne({ _id: req.params.id, userId: req.userId });
  if (!deck) throw httpError(404, 'Deck not found');
  return deck;
}

const isDue = (card, now = new Date()) => card.nextReviewAt <= now;

const summary = (deck) => ({
  _id: deck._id,
  name: deck.name,
  cardCount: deck.cards.length,
  dueCount: deck.cards.filter((c) => isDue(c)).length,
  sectionIds: deck.cards.map((c) => c.sectionId),
  createdAt: deck.createdAt,
  updatedAt: deck.updatedAt,
});

// Replace each card's sectionId with the full section (cards whose section was deleted are dropped).
async function withSections(deck, cards = deck.cards) {
  const sections = await Section.find({ _id: { $in: cards.map((c) => c.sectionId) } }).lean();
  const byId = new Map(sections.map((s) => [s._id.toString(), s]));
  return cards
    .filter((c) => byId.has(c.sectionId.toString()))
    .map((c) => ({ sectionId: c.sectionId, box: c.box, nextReviewAt: c.nextReviewAt, section: byId.get(c.sectionId.toString()) }));
}

router.get('/', async (req, res) => {
  const decks = await Deck.find({ userId: req.userId }).sort({ updatedAt: -1 });
  res.json(decks.map(summary));
});

router.post('/', async (req, res) => {
  const { name } = nameSchema.parse(req.body);
  const deck = await Deck.create({ userId: req.userId, name });
  res.status(201).json(summary(deck));
});

router.get('/:id', async (req, res) => {
  const deck = await findOwnDeck(req);
  res.json({ ...summary(deck), cards: await withSections(deck) });
});

router.patch('/:id', async (req, res) => {
  const { name } = nameSchema.parse(req.body);
  const deck = await findOwnDeck(req);
  deck.name = name;
  await deck.save();
  res.json(summary(deck));
});

router.delete('/:id', async (req, res) => {
  const deck = await findOwnDeck(req);
  await deck.deleteOne();
  res.status(204).end();
});

router.post('/:id/cards', async (req, res) => {
  const { sectionId } = addCardSchema.parse(req.body);
  const deck = await findOwnDeck(req);
  if (!(await Section.exists({ _id: sectionId }))) throw httpError(404, 'Section not found');
  // The filter makes the push atomic: it only happens if the card is not already there.
  const result = await Deck.updateOne(
    { _id: deck._id, 'cards.sectionId': { $ne: sectionId } },
    { $push: { cards: { sectionId, box: 1, nextReviewAt: new Date() } } },
  );
  if (result.modifiedCount === 0) throw httpError(409, 'This section is already in the deck');
  res.status(201).json(summary(await Deck.findById(deck._id)));
});

router.delete('/:id/cards/:sectionId', async (req, res) => {
  const deck = await findOwnDeck(req);
  const before = deck.cards.length;
  deck.cards = deck.cards.filter((c) => c.sectionId.toString() !== req.params.sectionId);
  if (deck.cards.length === before) throw httpError(404, 'Card not found in this deck');
  await deck.save();
  res.json(summary(deck));
});

router.get('/:id/due', async (req, res) => {
  const deck = await findOwnDeck(req);
  const now = new Date();
  res.json({ deckId: deck._id, name: deck.name, cards: await withSections(deck, deck.cards.filter((c) => isDue(c, now))) });
});

router.post('/:id/review', async (req, res) => {
  const { sectionId, correct } = reviewSchema.parse(req.body);
  const deck = await findOwnDeck(req);
  const card = deck.cards.find((c) => c.sectionId.toString() === sectionId);
  if (!card) throw httpError(404, 'Card not found in this deck');
  Object.assign(card, review(card.box, correct));
  await deck.save();
  res.json({ sectionId, box: card.box, nextReviewAt: card.nextReviewAt });
});

module.exports = router;
