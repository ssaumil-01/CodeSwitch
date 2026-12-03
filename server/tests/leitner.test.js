const { review, INTERVAL_DAYS } = require('../src/utils/leitner');

const NOW = new Date('2025-01-01T00:00:00Z');
const daysLater = (d) => new Date(NOW.getTime() + d * 86400000);

test('intervals are 1, 2, 4, 8, 16 days', () => {
  expect(INTERVAL_DAYS).toEqual([1, 2, 4, 8, 16]);
});

test.each([
  [1, 2, 2],
  [2, 3, 4],
  [3, 4, 8],
  [4, 5, 16],
])('correct answer in box %i moves to box %i, due in %i days', (box, nextBox, days) => {
  expect(review(box, true, NOW)).toEqual({ box: nextBox, nextReviewAt: daysLater(days) });
});

test('correct answer in box 5 stays in box 5 (max)', () => {
  expect(review(5, true, NOW)).toEqual({ box: 5, nextReviewAt: daysLater(16) });
});

test.each([1, 2, 3, 4, 5])('wrong answer in box %i goes back to box 1, due tomorrow', (box) => {
  expect(review(box, false, NOW)).toEqual({ box: 1, nextReviewAt: daysLater(1) });
});

test('defaults "now" to the current time', () => {
  const before = Date.now();
  const { nextReviewAt } = review(1, false);
  expect(nextReviewAt.getTime()).toBeGreaterThanOrEqual(before + 86400000);
});
