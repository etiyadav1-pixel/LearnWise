const test = require('node:test');
const assert = require('node:assert');
const rules = require('../public/game-rules.js');
const content = require('../public/content.js');
const config = require('../public/config.js');

const answer = (level, wrong = []) => Object.fromEntries(level.questions.map((q, i) =>
  [q.id, wrong.includes(i) ? (q.correct === 'A' ? 'B' : 'A') : q.correct]));

test('settings match the agreed rules', () => {
  assert.deepStrictEqual(config.timers, { '1': 20, '2': 35, '3a': 45, '3b': 45 });
  assert.strictEqual(config.unlockPercent, 70);
});

test('points go 10, 15, 20 and reset after a wrong answer', () => {
  assert.deepStrictEqual([0, 1, 2, 3].map(rules.questionPoints), [10, 15, 20, 25]);
  const l1 = content.byKey('1');
  assert.strictEqual(rules.gradeLevel(l1, answer(l1), 1).raw_points, 385);
  const g = rules.gradeLevel(l1, answer(l1, [3]), 1); // 3 right, 1 wrong, 7 right
  assert.strictEqual(g.raw_points, 45 + 175);
  assert.strictEqual(g.best_combo, 7);
});

test('running out of time counts as wrong', () => {
  const l1 = content.byKey('1');
  const g = rules.gradeLevel(l1, { ...answer(l1), Q1: null }, 1);
  assert.strictEqual(g.correct, 10);
  assert.deepStrictEqual(g.to_work_on, ['Impressions']);
});

test('retakes earn 50% then 25%', () => {
  assert.deepStrictEqual([1, 2, 3, 9].map(rules.attemptMultiplier), [1, 0.5, 0.25, 0.25]);
});

test('70% opens the next level, 69% does not', () => {
  const l2 = content.byKey('2'), l1 = content.byKey('1');
  assert.strictEqual(rules.gradeLevel(l2, answer(l2, [0, 1, 2]), 1).passed, true); // 7 of 10
  assert.strictEqual(rules.gradeLevel(l2, answer(l2, [0, 1, 2, 3]), 1).passed, false);
  assert.strictEqual(rules.gradeLevel(l1, answer(l1, [0, 1, 2, 3]), 1).passed, false); // 7 of 11 = 64%
});

test('scores round to the nearest percent', () => {
  const l1 = content.byKey('1');
  assert.strictEqual(rules.gradeLevel(l1, answer(l1, [0]), 1).percentage, 91); // 10 of 11
});

test('a topic is mastered only if every question on it was right', () => {
  const b = content.byKey('3b');
  const i = b.questions.findIndex(q => q.topic === 'CPA from CPM, CTR & CVR');
  const g = rules.gradeLevel(b, answer(b, [i]), 1);
  assert.ok(g.to_work_on.includes('CPA from CPM, CTR & CVR'));
  assert.ok(!g.mastered.includes('CPA from CPM, CTR & CVR'));
});

test('daily streak', () => {
  assert.deepStrictEqual(rules.nextStreak(0, null, '2026-12-22'), { streak: 1, last: '2026-12-22' });
  assert.strictEqual(rules.nextStreak(1, '2026-12-22', '2026-12-22').streak, 1); // same day
  assert.strictEqual(rules.nextStreak(1, '2026-12-31', '2027-01-01').streak, 2); // next day, new year
  assert.strictEqual(rules.nextStreak(9, '2026-12-20', '2026-12-22').streak, 1); // missed a day
  assert.strictEqual(rules.visibleStreak(4, '2026-12-21', '2026-12-22'), 4); // still alive today
  assert.strictEqual(rules.visibleStreak(4, '2026-12-20', '2026-12-22'), 0);
});

test('every question and quick check is complete', () => {
  const all = content.levels.flatMap(l => l.questions);
  assert.deepStrictEqual(content.levels.map(l => l.questions.length), [11, 10, 7, 7]);
  assert.strictEqual(new Set(all.map(q => q.id)).size, 35);
  for (const q of all) {
    for (const item of [q, q.quick]) {
      assert.strictEqual(new Set(Object.values(item.options)).size, 4, q.id);
      assert.ok(item.options[item.correct], q.id);
    }
    assert.ok(q.explain.title && q.explain.visual && q.explain.tip && q.quick.why, q.id);
  }
});
