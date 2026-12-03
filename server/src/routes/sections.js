const express = require('express');
const { z } = require('zod');
const Section = require('../models/Section');
const httpError = require('../utils/httpError');

const router = express.Router();
const { OLD_CODES, NEW_CODES, CHANGE_TYPES } = Section;
const ALL_CODES = [...OLD_CODES, ...NEW_CODES];

// Accept codes in any case ("ipc", "crpc") and return the canonical spelling.
const canonicalCode = (value) => ALL_CODES.find((c) => c.toLowerCase() === String(value).toLowerCase());

const searchSchema = z.object({
  q: z.string().trim().max(100).optional().default(''),
  code: z
    .string()
    .optional()
    .transform((v) => (v ? canonicalCode(v) ?? '__invalid__' : undefined))
    .refine((v) => v !== '__invalid__', { message: `code must be one of ${ALL_CODES.join(', ')}` }),
  changeType: z.enum(CHANGE_TYPES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// "302", "498A", "103(1)" — something that looks like a section number.
const SECTION_NUMBER = /^\d+[A-Z]{0,2}(\(\d+\))?$/i;
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/sections?q=&code=&changeType=&page=&limit=
router.get('/', async (req, res) => {
  const { q: rawQ, code: codeParam, changeType, page, limit } = searchSchema.parse(req.query);
  let q = rawQ;
  let code = codeParam;

  // Allow "IPC 302" or "BNS 103(1)" typed straight into the search bar.
  const prefixed = q.match(/^([a-z.]+)\s+(\S+)$/i);
  if (prefixed && canonicalCode(prefixed[1].replace(/\./g, ''))) {
    code = canonicalCode(prefixed[1].replace(/\./g, ''));
    q = prefixed[2];
  }

  const filter = {};
  if (code) filter[OLD_CODES.includes(code) ? 'oldCode' : 'newCode'] = code;
  if (changeType) filter.changeType = changeType;

  let query;
  if (q && SECTION_NUMBER.test(q)) {
    // Exact section match on either side; "103" also matches sub-sections like "103(1)".
    const n = q.toUpperCase();
    const sub = new RegExp(`^${escapeRegex(n)}(\\(|$)`, 'i');
    Object.assign(filter, { $or: [{ oldSection: n }, { newSection: sub }] });
    query = Section.find(filter).collation({ locale: 'en', numericOrdering: true }).sort({ oldCode: 1, oldSection: 1 });
  } else if (q) {
    const textCount = await Section.countDocuments({ ...filter, $text: { $search: q } });
    if (textCount > 0) {
      Object.assign(filter, { $text: { $search: q } });
      query = Section.find(filter, { score: { $meta: 'textScore' } }).sort({ score: { $meta: 'textScore' } });
    } else {
      // Full-text search only matches whole words; fall back to a prefix match so "murd" still finds "murder".
      const prefix = new RegExp(`\\b${escapeRegex(q)}`, 'i');
      Object.assign(filter, { $or: [{ title: prefix }, { keywords: prefix }] });
      query = Section.find(filter).collation({ locale: 'en', numericOrdering: true }).sort({ oldCode: 1, oldSection: 1 });
    }
  } else {
    query = Section.find(filter).collation({ locale: 'en', numericOrdering: true }).sort({ oldCode: 1, oldSection: 1 });
  }

  const [results, total] = await Promise.all([
    query.skip((page - 1) * limit).limit(limit).lean(),
    Section.countDocuments(filter),
  ]);
  res.json({ results, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

// GET /api/sections/lookup/IPC/302
router.get('/lookup/:oldCode/:oldSection', async (req, res) => {
  const oldCode = canonicalCode(req.params.oldCode);
  if (!OLD_CODES.includes(oldCode)) throw httpError(400, `oldCode must be one of ${OLD_CODES.join(', ')}`);
  const section = await Section.findOne({ oldCode, oldSection: req.params.oldSection.toUpperCase() }).lean();
  if (!section) throw httpError(404, `No mapping found for ${oldCode} ${req.params.oldSection}`);
  res.json(section);
});

// GET /api/sections/:id
router.get('/:id', async (req, res) => {
  const section = await Section.findById(req.params.id).lean();
  if (!section) throw httpError(404, 'Section not found');
  res.json(section);
});

module.exports = router;
