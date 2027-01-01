const test = require('node:test');
const assert = require('node:assert');
const rules = require('../public/game-rules.js');
const content = require('../public/content.js');
const config = require('../public/config.js');

const answer = (level, wrong = []) => Object.fromEntries(level.questions.map((q, i) =>
  [q.id, wrong.includes(i) ? (q.correct === 'A' ? 'B' : 'A') : q.correct]));

test('settings match the agreed rules', () => {
  assert.deepStrictEqual(config.timers, { '1': 20, '2': 35, '3': 30, '4': 45 });
  assert.deepStrictEqual(config.proTimers, { normal: 60, table: 90 });
  assert.strictEqual(config.unlockPercent, 70);
});

test('points go 10, 15, 20 and reset after a wrong answer', () => {
  assert.deepStrictEqual([0, 1, 2, 3].map(rules.questionPoints), [10, 15, 20, 25]);
  const l1 = content.byKey('1');
  assert.strictEqual(rules.gradeLevel(l1, answer(l1), 1).raw_points, 520);
  const g = rules.gradeLevel(l1, answer(l1, [3]), 1); // 3 right, 1 wrong, 9 right
  assert.strictEqual(g.raw_points, 45 + 270);
  assert.strictEqual(g.best_combo, 9);
});

test('there is one answer to each question: a second letter never counts', () => {
  const l1 = content.byKey('1');
  const clean = rules.gradeLevel(l1, { ...answer(l1), Q3: 'A' }, 1); // Q3 is B: 2 right, a miss, then 10 right
  assert.strictEqual(clean.correct, 12);
  assert.strictEqual(clean.raw_points, 25 + 325);
  assert.deepStrictEqual(clean.to_work_on, ['Frequency']);
  for (const picks of ['AB', 'BA', 'ACB', 'BB']) assert.deepStrictEqual(rules.gradeLevel(l1, { ...answer(l1), Q3: picks }, 1), clean, picks);
  assert.ok(!('tries' in config));
});

test('running out of time counts as wrong', () => {
  const l1 = content.byKey('1');
  const g = rules.gradeLevel(l1, { ...answer(l1), Q1: null }, 1);
  assert.strictEqual(g.correct, 12);
  assert.deepStrictEqual(g.to_work_on, ['Impressions']);
});

test('retakes earn 50% then 25%', () => {
  assert.deepStrictEqual([1, 2, 3, 9].map(rules.attemptMultiplier), [1, 0.5, 0.25, 0.25]);
});

test('70% opens the next level, 69% does not', () => {
  const l2 = content.byKey('2'), l1 = content.byKey('1');
  assert.strictEqual(rules.gradeLevel(l2, answer(l2, [0, 1, 2]), 1).passed, true); // 8 of 11 = 73%
  assert.strictEqual(rules.gradeLevel(l2, answer(l2, [0, 1, 2, 3]), 1).passed, false);
  assert.strictEqual(rules.gradeLevel(l1, answer(l1, [0, 1, 2]), 1).passed, true); // 10 of 13 = 77%
  assert.strictEqual(rules.gradeLevel(l1, answer(l1, [0, 1, 2, 3]), 1).passed, false); // 9 of 13 = 69%
  const l3 = content.byKey('3');
  assert.strictEqual(rules.gradeLevel(l3, answer(l3, [0, 1, 2]), 1).passed, true); // 7 of 10 = 70%
});

test('scores round to the nearest percent', () => {
  const l1 = content.byKey('1');
  assert.strictEqual(rules.gradeLevel(l1, answer(l1, [0]), 1).percentage, 92); // 12 of 13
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

test('CPM sits between CVR and CPC & CPA, and ROAS comes last', () => {
  assert.deepStrictEqual(content.byKey('1').questions.slice(-4).map(q => q.topic), ['Conversion Rate (CVR)', 'CPM', 'CPC & CPA', 'ROAS']);
});

test('every question and quick check is complete', () => {
  const all = content.levels.concat(content.pro).flatMap(l => l.questions);
  assert.deepStrictEqual(content.levels.map(l => l.questions.length), [13, 11, 10, 17, 0, 0, 0]);
  assert.strictEqual(content.pro.questions.length, 10);
  assert.strictEqual(new Set(all.map(q => q.id)).size, 61);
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

test('every question has an explanation that fills its page', () => {
  for (const level of content.levels.concat(content.pro)) for (const q of level.questions) {
    const e = q.explain;
    assert.ok(e && e.title && e.leo && e.visual && e.visual.type, q.id);
    if (!level.brief && !e.brief) assert.ok(e.formula.length && e.working.length, q.id + ' shows its formula and working');
  }
});

test("Leo's tip screens: in Learn only, and on every worked sum", () => {
  const all = content.levels.flatMap((l) => l.questions);
  for (const q of all) assert.ok(q.explain.leo, q.id);
  const marked = all.filter((q) => q.explain.tipScreen);
  assert.deepEqual(content.byKey('1').questions.filter((q) => q.explain.tipScreen).map((q) => q.topic), ['Frequency', 'Landing Page Views', 'Conversion Rate (CVR)', 'CPC & CPA', 'ROAS']);
  for (const key of ['2', '3', '4']) assert.ok(content.byKey(key).questions.every((q) => q.explain.tipScreen), 'Level ' + key);
  assert.ok(content.pro.questions.every((q) => !q.explain.tipScreen), 'none in Pro');
  const tips = all.concat(content.pro.questions).map((q) => q.explain.tip).filter(Boolean);
  assert.equal(new Set(tips).size, tips.length, 'no tip repeats');
  for (const q of marked) assert.ok(q.explain.tip, q.id);
  for (const level of content.levels) {
    for (const q of level.questions) assert.equal(q.explain.leo === 'Simpler than it looks. Promise.', level.key === '4', q.id);
  }
});

test('Level 4 serves one question from each slot, and a retake never repeats the last try', () => {
  const l4 = content.byKey('4');
  const served = (n) => rules.servedLevel(l4, n).questions.map((q) => q.id);
  assert.deepEqual(served(1), ['L3_A_Q1', 'L3_A_Q3', 'L3_A_Q5', 'L3_B_Q2', 'L3_B_Q3', 'L3_A_Q7']);
  const seen = new Set();
  for (let n = 1; n <= 12; n++) {
    served(n).forEach((id, i) => { assert.ok(l4.slots[i].includes(id)); assert.notEqual(id, served(n + 1)[i]); seen.add(id); });
  }
  assert.equal(seen.size, 17, 'every question in the bank gets its turn');
  const passes = (wrong) => { const s = rules.servedLevel(l4, 1); return rules.gradeLevel(l4, answer(s, wrong), 1); };
  assert.equal(passes([0]).total, 6);
  assert.deepEqual([passes([0]).passed, passes([0, 1]).passed], [true, false]); // 5 of 6, then 4 of 6
});

test('a two-box question gives its mark only when both boxes are right', () => {
  const pairs = content.pro.questions.filter((q) => q.pair);
  assert.equal(pairs.length, 2);
  for (const q of pairs) {
    for (const option of Object.values(q.options)) assert.equal(option.split(' → ').length, 2, q.id);
    const c = q.correct, w = c === 'A' ? 'B' : 'A';
    const mark = (picks) => rules.gradeLevel({ questions: [q] }, { [q.id]: picks }, 1).correct;
    assert.deepEqual([c + c, c + w, w + c, w + w, c, w + c + c + c, null].map(mark), [1, 0, 0, 0, 0, 0, 0], q.id);
  }
});

test('every Pro question names a level to practise, and no two share a topic', () => {
  const { questions } = content.pro;
  assert.deepEqual(questions.map((q) => q.level), [1, 2, 3, 4, 4, 5, 5, 6, 7, 7]);
  assert.equal(new Set(questions.map((q) => q.topic)).size, 10);
  const learn = content.levels.flatMap((l) => l.questions.map((q) => q.question));
  assert.ok(questions.every((q) => !learn.includes(q.question)));
});
