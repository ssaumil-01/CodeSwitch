// Loads server/data/sections.csv into MongoDB. Safe to run many times: it upserts instead of inserting.
// Usage: npm run seed   (uses MONGODB_URI from server/.env)
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { parse } = require('csv-parse/sync');
const config = require('../config');
const Section = require('../models/Section');

const CSV_PATH = path.join(__dirname, '..', '..', 'data', 'sections.csv');

// Turn one CSV row (all strings) into a Section document.
function rowToSection(row) {
  const blankToNull = (v) => (v && v.trim() ? v.trim() : null);
  return {
    oldCode: row.oldCode.trim(),
    oldSection: blankToNull(row.oldSection)?.toUpperCase() ?? null,
    newCode: row.newCode.trim(),
    newSection: blankToNull(row.newSection),
    title: row.title.trim(),
    oldSummary: row.oldSummary.trim(),
    newSummary: row.newSummary.trim(),
    changeNote: row.changeNote.trim(),
    changeType: row.changeType.trim(),
    keywords: row.keywords.split(';').map((k) => k.trim().toLowerCase()).filter(Boolean),
    verified: row.verified.trim().toLowerCase() === 'true',
    source: row.source.trim(),
  };
}

function readCsv(csvPath = CSV_PATH) {
  const rows = parse(fs.readFileSync(csvPath, 'utf8'), { columns: true, skip_empty_lines: true, trim: false });
  return rows.map(rowToSection);
}

async function seedSections(sections) {
  // Rows with an old section are keyed on oldCode+oldSection; brand-new offences on newCode+newSection.
  const ops = sections.map((s) => ({
    updateOne: {
      filter: s.oldSection
        ? { oldCode: s.oldCode, oldSection: s.oldSection }
        : { oldSection: null, newCode: s.newCode, newSection: s.newSection },
      update: { $set: s },
      upsert: true,
    },
  }));
  await Section.syncIndexes();
  return Section.bulkWrite(ops);
}

async function main() {
  const sections = readCsv();
  await mongoose.connect(config.mongoUri);
  const result = await seedSections(sections);
  console.log(`[seed] ${sections.length} rows read: ${result.upsertedCount} inserted, ${result.modifiedCount} updated`);
  await mongoose.disconnect();
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[seed] failed:', err.message);
    process.exit(1);
  });
}

module.exports = { readCsv, rowToSection, seedSections };
