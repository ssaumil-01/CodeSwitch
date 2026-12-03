// The judgment annotator. Pure functions: no database, no Express — just text in, segments out.
//
// annotate(text, sections) -> [{ type: 'text', value }, { type: 'ref', value, oldCode, oldSection, group, match }]
// Joining every segment's `value` gives back the original text exactly.

// How each old act is written in the wild. Dotted forms need all dots ("I.E.A.") so "i.e. a" never matches.
const ACTS = [
  { code: 'IPC', pattern: String.raw`I\.\s?P\.\s?C\.?|IPC|(?:Indian\s+)?Penal\s+Code(?:,?\s+1860)?` },
  { code: 'CrPC', pattern: String.raw`Cr\.?\s?P\.?\s?C\.?|Code\s+of\s+Criminal\s+Procedure(?:,?\s+1973)?|Criminal\s+Procedure\s+Code` },
  { code: 'IEA', pattern: String.raw`I\.E\.A\.?|IEA|(?:Indian\s+)?Evidence\s+Act(?:,?\s+1872)?` },
].map((a) => ({ ...a, exact: new RegExp(`^(?:${a.pattern})$`, 'i') }));

// "Section", "Sections", "Sec.", "S.", "ss.", "u/s", "U/S", "u/ss."
const INTRO = String.raw`\b(?:sections?|secs?\.?|ss?\.|u\s*\/\s*ss?\.?)\s*`;
// A section number: 1–3 digits, optional 1–2 letter suffix (498A), optional sub-section "(1)".
// 1–3 digits on purpose: years like 2020 can never be a section of these acts.
const NUM = String.raw`\b\d{1,3}(?:[a-z]{1,2})?(?![a-z0-9])(?:\s?\(\d{1,2}\))?`;
// Between numbers in a list: "302/34", "302, 307 and 34", "302 & 34", "302 r/w 34", "302 read with Section 34".
const SEP = String.raw`\s*(?:,\s*(?:and\s+)?|\/|&|\band\b|\bor\b|\br\/w\b|\bread\s+with\b)\s*`;
const ITEM = `(?:${INTRO})?${NUM}`;
// Between the numbers and the act: "302 IPC", "302, IPC", "302 of IPC", "302 of the Indian Penal Code".
const JOIN = String.raw`\s*(?:,\s*)?(?:of\s+)?(?:the\s+)?`;
const ACT_ANY = ACTS.map((a) => `(?:${a.pattern})`).join('|');

// Group 1 = intro, group 2 = the list of numbers, group 3 = the act name.
const CITATION_RE = new RegExp(`(${INTRO})?(${ITEM}(?:${SEP}${ITEM})*)${JOIN}(${ACT_ANY})(?![a-z])`, 'gi');
// Used inside one citation to pull out each number. Group 1 = "498A" (no sub-section).
const NUMBER_RE = /\b(\d{1,3}(?:[a-z]{1,2})?)(?![a-z0-9])(?:\s?\(\d{1,2}\))?/gi;

function annotate(text, sections = []) {
  const byKey = new Map(
    sections.filter((s) => s.oldSection).map((s) => [`${s.oldCode}:${s.oldSection.toUpperCase()}`, s]),
  );
  const segments = [];
  const pushText = (value) => {
    if (!value) return;
    const prev = segments[segments.length - 1];
    if (prev && prev.type === 'text') prev.value += value;
    else segments.push({ type: 'text', value });
  };

  let last = 0;
  let group = 0;
  for (const m of text.matchAll(CITATION_RE)) {
    const start = m.index;
    const end = start + m[0].length;
    const oldCode = ACTS.find((a) => a.exact.test(m[3])).code;
    const items = [...((m[1] || '') + m[2]).matchAll(NUMBER_RE)];

    pushText(text.slice(last, start));
    items.forEach((item, i) => {
      // The first ref also covers the intro ("Section 420"); the last ref also covers the act name ("34 IPC").
      const refStart = i === 0 ? start : start + item.index;
      const refEnd = i === items.length - 1 ? end : start + item.index + item[0].length;
      if (i > 0) {
        const prev = items[i - 1];
        pushText(text.slice(start + prev.index + prev[0].length, refStart));
      }
      const oldSection = item[1].toUpperCase();
      segments.push({
        type: 'ref',
        value: text.slice(refStart, refEnd),
        oldCode,
        oldSection,
        group, // refs from the same citation share a group number
        match: byKey.get(`${oldCode}:${oldSection}`) ?? null,
      });
    });
    group += 1;
    last = end;
  }
  pushText(text.slice(last));
  return segments;
}

// Rebuild the text with the new sections appended after each citation:
// "Section 420 IPC" -> "Section 420 IPC [now BNS 318(4)]"
function toConvertedText(segments) {
  let out = '';
  segments.forEach((seg, i) => {
    out += seg.value;
    if (seg.type !== 'ref') return;
    const nextRef = segments.slice(i + 1).find((s) => s.type === 'ref');
    if (nextRef && nextRef.group === seg.group) return; // not the end of this citation yet

    const refs = segments.filter((s) => s.type === 'ref' && s.group === seg.group);
    const mapped = refs.filter((r) => r.match && r.match.newSection);
    const parts = [];
    if (mapped.length) parts.push(`now ${mapped.map((r) => `${r.match.newCode} ${r.match.newSection}`).join(', ')}`);
    for (const r of refs.filter((x) => !mapped.includes(x))) {
      parts.push(`${r.oldCode} ${r.oldSection}: ${r.match ? 'repealed' : 'no mapping found'}`);
    }
    out += ` [${parts.join('; ')}]`;
  });
  return out;
}

module.exports = { annotate, toConvertedText };
