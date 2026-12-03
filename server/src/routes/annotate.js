const express = require('express');
const { z } = require('zod');
const Section = require('../models/Section');
const { annotate, toConvertedText } = require('../utils/annotate');

const router = express.Router();

const bodySchema = z.object({
  text: z.string({ required_error: 'text is required' }).min(1, 'text cannot be empty').max(20000, 'text must be at most 20,000 characters'),
});

// POST /api/annotate  { text }  ->  { segments, converted, stats }
router.post('/', async (req, res) => {
  const { text } = bodySchema.parse(req.body);
  // shortcut: loads every section per request; fine for a few hundred rows, cache in memory if the table grows to thousands.
  const sections = await Section.find({ oldSection: { $ne: null } }).lean();
  const segments = annotate(text, sections);
  const refs = segments.filter((s) => s.type === 'ref');
  res.json({
    segments,
    converted: toConvertedText(segments),
    stats: { refs: refs.length, matched: refs.filter((r) => r.match).length },
  });
});

module.exports = router;
