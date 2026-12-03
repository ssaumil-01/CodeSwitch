const mongoose = require('mongoose');

const OLD_CODES = ['IPC', 'CrPC', 'IEA'];
const NEW_CODES = ['BNS', 'BNSS', 'BSA'];
const CHANGE_TYPES = ['renumbered', 'modified', 'new', 'repealed', 'merged'];

const sectionSchema = new mongoose.Schema({
  oldCode: { type: String, enum: OLD_CODES, required: true },
  oldSection: { type: String, default: null }, // null only for brand-new offences (changeType "new")
  newCode: { type: String, enum: NEW_CODES, required: true },
  newSection: { type: String, default: null }, // null when repealed
  title: { type: String, required: true },
  oldSummary: { type: String, default: '' },
  newSummary: { type: String, default: '' },
  changeNote: { type: String, default: '' },
  changeType: { type: String, enum: CHANGE_TYPES, required: true },
  keywords: { type: [String], default: [] },
  verified: { type: Boolean, default: false },
  source: { type: String, default: '' },
});

// Unique per old section. The partial filter lets several "new" rows (oldSection null) coexist.
sectionSchema.index(
  { oldCode: 1, oldSection: 1 },
  { unique: true, partialFilterExpression: { oldSection: { $type: 'string' } } },
);
sectionSchema.index({ title: 'text', keywords: 'text' });

module.exports = mongoose.model('Section', sectionSchema);
module.exports.OLD_CODES = OLD_CODES;
module.exports.NEW_CODES = NEW_CODES;
module.exports.CHANGE_TYPES = CHANGE_TYPES;
