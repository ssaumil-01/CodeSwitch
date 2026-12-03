// Leitner spaced repetition, as a pure function so it is easy to test.
// Boxes 1..5. Correct -> up one box (max 5). Wrong -> back to box 1.
// The next review is scheduled from the card's NEW box: 1, 2, 4, 8 or 16 days.
const INTERVAL_DAYS = [1, 2, 4, 8, 16];
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_BOX = INTERVAL_DAYS.length;

function review(box, correct, now = new Date()) {
  const nextBox = correct ? Math.min(box + 1, MAX_BOX) : 1;
  return { box: nextBox, nextReviewAt: new Date(now.getTime() + INTERVAL_DAYS[nextBox - 1] * DAY_MS) };
}

module.exports = { review, INTERVAL_DAYS, MAX_BOX };
