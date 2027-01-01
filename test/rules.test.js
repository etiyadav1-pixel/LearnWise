const test = require('node:test');
const assert = require('node:assert');
const rules = require('../public/game-rules.js');
const content = require('../public/content.js');
const config = require('../public/config.js');

const answer = (level, wrong = []) => Object.fromEntries(level.questions.map((q, i) =>
  [q.id, wrong.includes(i) ? (q.correct === 'A' ? 'B' : 'A') : q.correct]));

test('settings match the agreed rules', () => {
  assert.deepStrictEqual(config.timers, { '1': 20, '2': 35, '4': 45 });
  assert.strictEqual(config.unlockPercent, 70);
});

test('points go 10, 15, 20 and reset after a wrong answer', () => {
  assert.deepStrictEqual([0, 1, 2, 3].map(rules.questionPoints), [10, 15, 20, 25]);
  const l1 = content.byKey('1');
  assert.strictEqual(rules.gradeLevel(l1, answer(l1), 1).raw_points, 450);
  const g = rules.gradeLevel(l1, answer(l1, [3]), 1); // 3 right, 1 wrong, 8 right
  assert.strictEqual(g.raw_points, 45 + 220);
  assert.strictEqual(g.best_combo, 8);
});

test('a right answer at the second try counts, but the combo starts again', () => {
  const l1 = content.byKey('1');
  const g = rules.gradeLevel(l1, { ...answer(l1), Q3: 'AB' }, 1); // 2 right, then B at the second try, then 9 right
  assert.strictEqual(g.correct, 12);
  assert.strictEqual(g.raw_points, 25 + 325);
  assert.deepStrictEqual(g.to_work_on, []);
  assert.deepStrictEqual(rules.gradeLevel(l1, { ...answer(l1), Q3: 'AC' }, 1).to_work_on, ['Frequency']);
  assert.strictEqual(rules.gradeLevel(l1, { ...answer(l1), Q3: 'ACB' }, 1).correct, 11); // no third try
});

test('running out of time counts as wrong', () => {
  const l1 = content.byKey('1');
  const g = rules.gradeLevel(l1, { ...answer(l1), Q1: null }, 1);
  assert.strictEqual(g.correct, 11);
  assert.deepStrictEqual(g.to_work_on, ['Impressions']);
});

test('retakes earn 50% then 25%', () => {
  assert.deepStrictEqual([1, 2, 3, 9].map(rules.attemptMultiplier), [1, 0.5, 0.25, 0.25]);
});

test('70% opens the next level, 69% does not', () => {
  const l2 = content.byKey('2'), l1 = content.byKey('1');
  assert.strictEqual(rules.gradeLevel(l2, answer(l2, [0, 1, 2]), 1).passed, true); // 7 of 10
  assert.strictEqual(rules.gradeLevel(l2, answer(l2, [0, 1, 2, 3]), 1).passed, false);
  assert.strictEqual(rules.gradeLevel(l1, answer(l1, [0, 1, 2]), 1).passed, true); // 9 of 12 = 75%
  assert.strictEqual(rules.gradeLevel(l1, answer(l1, [0, 1, 2, 3]), 1).passed, false); // 8 of 12 = 67%
});

test('scores round to the nearest percent', () => {
  const l1 = content.byKey('1');
  assert.strictEqual(rules.gradeLevel(l1, answer(l1, [0]), 1).percentage, 92); // 11 of 12
});

test('a topic is mastered only if every question on it was right', () => {
  const b = content.byKey('4');
  const i = b.questions.findIndex(q => q.topic === 'CPA from CPM, CTR & CVR');
  const g = rules.gradeLevel(b, answer(b, [i]), 1);
  assert.ok(g.to_work_on.includes('CPA from CPM, CTR & CVR'));
  assert.ok(!g.mastered.includes('CPA from CPM, CTR & CVR'));
});

test('about 1 in 5 passed levels wins the chest', () => {
  let won = 0;
  for (let i = 0; i < 5000; i++) if (rules.chestBonus({ passed: true }, require('node:crypto').randomUUID())) won++;
  assert.ok(won > 850 && won < 1150, won + ' of 5000');
});

test('daily streak', () => {
  assert.deepStrictEqual(rules.nextStreak(0, null, '2026-12-22'), { streak: 1, last: '2026-12-22' });
  assert.strictEqual(rules.nextStreak(1, '2026-12-22', '2026-12-22').streak, 1); // same day
  assert.strictEqual(rules.nextStreak(1, '2026-12-31', '2027-01-01').streak, 2); // next day, new year
  assert.strictEqual(rules.nextStreak(9, '2026-12-20', '2026-12-22').streak, 1); // missed a day
  assert.strictEqual(rules.visibleStreak(4, '2026-12-21', '2026-12-22'), 4); // still alive today
  assert.strictEqual(rules.visibleStreak(4, '2026-12-20', '2026-12-22'), 0);
});

test('CPM sits between CVR and CPC & CPA', () => {
  assert.deepStrictEqual(content.byKey('1').questions.slice(-3).map(q => q.topic), ['Conversion Rate (CVR)', 'CPM', 'CPC & CPA']);
});

test('every question and quick check is complete', () => {
  const all = content.levels.flatMap(l => l.questions);
  assert.deepStrictEqual(content.levels.map(l => l.questions.length), [12, 10, 0, 14, 0, 0, 0]);
  assert.strictEqual(new Set(all.map(q => q.id)).size, 36);
  for (const q of all) {
    for (const item of [q, q.quick]) {
      assert.strictEqual(new Set(Object.values(item.options)).size, 4, q.id);
      assert.ok(item.options[item.correct], q.id);
    }
    assert.ok(q.explain.title && q.explain.visual && q.quick.why, q.id);
    assert.ok(content.reason(q) && !content.reason(q).includes('*'), q.id);
    for (const step of q.steps || []) {
      assert.ok(step.ask && step.options.includes(step.answer) && new Set(step.options).size === step.options.length, q.id + ': ' + step.ask);
    }
  }
});

test('every level has its name and the words for its own page', () => {
  assert.deepEqual(content.levels.map((l) => l.title), ['Lingo', 'Numbers', 'Signals', 'Deep Dive', 'Leaks', 'Face-off', 'Fix It']);
  assert.deepEqual(content.levels.map((l) => l.key), ['1', '2', '3', '4', '5', '6', '7'], 'scores are saved under these keys');
  for (const { title, intro } of content.levels) {
    assert.ok(intro.hook && intro.leo, title);
    assert.equal(intro.learn.length, 3, title);
  }
});

test("explanations: Leo's own line on each, and a tip screen only where it is marked", () => {
  const all = content.levels.flatMap((l) => l.questions);
  for (const q of all) assert.ok(q.explain.leo, q.id);
  const marked = all.filter((q) => q.explain.tipScreen);
  assert.deepEqual(marked.map((q) => q.topic).sort(), ['CPC & CPA', 'Conversion Rate (CVR)', 'Frequency', 'Landing Page Views']);
  for (const q of marked) assert.ok(q.explain.tip, q.id);
  for (const level of content.levels) {
    for (const q of level.questions) assert.equal(q.explain.leo === 'Simpler than it looks. Promise.', level.key === '4', q.id);
  }
});
