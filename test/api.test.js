const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const http = require('node:http');
const { createFakeSupabase } = require('./fake-supabase.js');
const content = require('../public/content.js');
const rules = require('../public/game-rules.js');

const listen = server => new Promise(done => server.listen(0, '127.0.0.1', () => done(`http://127.0.0.1:${server.address().port}`)));
const day = offset => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

let base, fake, app;
test.before(async () => {
  fake = createFakeSupabase();
  process.env.SUPABASE_URL = await listen(fake.server);
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  const handler = require('../api/index.js');
  app = http.createServer((req, res) => {
    res.status = code => { res.statusCode = code; return res; };
    res.json = data => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(data)); };
    handler(req, res);
  });
  base = await listen(app);
});
test.after(() => { app.close(); fake.server.close(); app.closeAllConnections(); fake.server.closeAllConnections(); });

async function call(method, path, { id, body, date = day(0) } = {}) {
  const r = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Local-Date': date, ...(id ? { 'X-Student-Id': id } : {}) },
    body: body && JSON.stringify(body)
  });
  return { status: r.status, data: await r.json() };
}
const signup = async name => (await call('POST', '/api/auth/signup', { body: { student_name: name, password: 'secret1' } })).data.student_id;
const right = (key, attemptNo = 1) => Object.fromEntries(rules.servedLevel(content.byKey(key), attemptNo).questions.map(q => [q.id, q.correct]));
// An attempt key that does, or does not, win the surprise chest.
const keyFor = lucky => {
  for (;;) {
    const key = crypto.randomUUID();
    if (Boolean(rules.chestBonus({ passed: true }, key)) === lucky) return key;
  }
};
const finish = (id, level, extra = {}) => call('POST', '/api/complete-level', {
  id, date: extra.local_date, body: { attempt_key: keyFor(false), level, answers: content.byKey(level) ? right(level) : {}, local_date: day(0), ...extra }
});

test('retakes add 100%, 50%, 25%, and a repeated save counts once', async () => {
  const id = await signup('Asha');
  const key = keyFor(false);
  assert.strictEqual((await finish(id, '1', { attempt_key: key })).data.points, 520);
  assert.strictEqual((await finish(id, '1', { attempt_key: key })).data.attempt_no, 1);
  assert.strictEqual((await finish(id, '1')).data.points, 260);
  assert.strictEqual((await finish(id, '1')).data.points, 130);
  const { data } = await call('GET', '/api/player', { id });
  assert.strictEqual(data.total_points, 520 + 260 + 130);
  assert.deepStrictEqual(data.levels['1'], { attempts: 3, best: 100, points: 910, passed: true });
});

test('a lucky level saves 20 bonus XP, but only when it is passed', async () => {
  const id = await signup('Lucky');
  assert.strictEqual((await finish(id, '2', { attempt_key: keyFor(true) })).data.points, 385 + 20);
  const wrong = Object.fromEntries(Object.keys(right('2')).map(q => [q, null]));
  assert.strictEqual((await finish(id, '2', { attempt_key: keyFor(true), answers: wrong })).data.points, 0);
});

test('two saves at the same moment get different attempt numbers', async () => {
  const id = await signup('Bela');
  const both = await Promise.all([finish(id, '2'), finish(id, '2')]);
  assert.deepStrictEqual(both.map(r => r.data.attempt_no).sort(), [1, 2]);
});

test('daily streak grows on the next day and cannot be faked with old dates', async () => {
  const id = await signup('Chirag');
  assert.strictEqual((await finish(id, '1', { local_date: day(-1) })).data.player.daily_streak, 1);
  assert.strictEqual((await finish(id, '1')).data.player.daily_streak, 2);
  assert.strictEqual((await finish(id, '1')).data.player.daily_streak, 2);
  await finish(id, '1', { local_date: day(-30) });
  assert.strictEqual((await call('GET', '/api/player', { id })).data.daily_streak, 2);
});

test('leaderboard tabs rank by points and always include my own place', async () => {
  const id = await signup('Divya');
  await finish(id, '4');
  const l4 = (await call('GET', '/api/leaderboard?tab=4', { id })).data;
  assert.deepStrictEqual(l4.rows, [{ rank: 1, name: 'Divya', points: 135, is_me: true }]);
  const l1 = (await call('GET', '/api/leaderboard?tab=1', { id })).data;
  assert.deepStrictEqual(l1.rows.map(r => r.name), ['Chirag', 'Asha']);
  assert.deepStrictEqual(l1.me, { name: 'Divya', points: 0, rank: 3 });
  const overall = (await call('GET', '/api/leaderboard')).data;
  assert.deepStrictEqual(overall.rows.map(r => r.points), [...overall.rows.map(r => r.points)].sort((a, b) => b - a));
  assert.strictEqual(overall.me, null);
  assert.ok(!JSON.stringify(overall).includes(id), 'account ids are never sent to other people');
});

test('levels passed in the old app stay open', async () => {
  const id = await signup('Esha');
  fake.state.users.find(u => u.id === id).user_metadata.level_scores = { 1: { percentage: 82 }, 2: { percentage: 60 } };
  const { data } = await call('GET', '/api/player', { id });
  assert.deepStrictEqual(data.levels, { 1: { attempts: 0, best: 0, points: 0, passed: true } });
  assert.strictEqual(data.total_points, 0);
});

test('the new Level 3 saves under its own name, apart from the old Level 3', async () => {
  const id = await signup('Kiran');
  const part = key => Object.fromEntries(content.oldPart(key).questions.map(q => [q.id, q.correct]));
  await finish(id, '3a', { answers: part('3a') });
  assert.strictEqual((await finish(id, '3')).data.attempt_no, 1);
  const { data } = await call('GET', '/api/player', { id });
  assert.deepStrictEqual(data.levels['3'], { attempts: 1, best: 100, points: 325, passed: true });
  assert.deepStrictEqual(data.levels['4'], { attempts: 1, best: 0, points: 175, passed: false });
  assert.strictEqual(data.total_points, 325 + 175);
  assert.strictEqual((await call('GET', '/api/leaderboard?tab=3', { id })).data.me.points, 325);
  assert.strictEqual((await call('GET', '/api/leaderboard?tab=4', { id })).data.me.points, 175);
});

test('before the second SQL file is run, a Level 3 result is kept, not lost', async () => {
  const id = await signup('Lata');
  const all = fake.state.levels;
  fake.state.levels = ['1', '2', '3a', '3b'];
  const r = await finish(id, '3');
  fake.state.levels = all;
  assert.strictEqual(r.status, 503); // the browser only drops a result after a 400
  assert.strictEqual(r.data.code, 'setup_needed');
});

test('Level 4 is scored on the 6 questions served, and refuses any other set', async () => {
  const id = await signup('Mohan');
  await finish(id, '4', { answers: { ...right('4'), L3_A_Q1: null } });
  const saved = fake.state.level_attempts.find(a => a.student_id === id);
  assert.deepStrictEqual([saved.correct, saved.total, saved.percentage], [5, 6, 83]);
  assert.strictEqual((await finish(id, '4', { answers: { ...right('4'), L3_A_Q2: 'A' } })).status, 400); // two from one slot
  const { L3_A_Q7, ...five } = right('4');
  assert.strictEqual((await finish(id, '4', { answers: five })).status, 400);
});

test('the server counts only one answer to each question', async () => {
  const id = await signup('Tara');
  const answers = right('3');
  const [first, second, third, fourth] = Object.keys(answers);
  for (const q of [first, second, third, fourth]) answers[q] = (answers[q] === 'A' ? 'B' : 'A') + answers[q]; // wrong, then right
  await finish(id, '3', { answers });
  const saved = fake.state.level_attempts.find(a => a.student_id === id);
  assert.deepStrictEqual([saved.correct, saved.total, saved.percentage], [6, 10, 60]);
});

test('results finished before the new questions were added still save', async () => {
  const id = await signup('Nisha');
  const before = key => Object.fromEntries(content.byKey(key).questions.filter(q => !q.added).map(q => [q.id, q.correct]));
  for (const [key, total] of [['1', 12], ['2', 10], ['4', 14]]) {
    assert.strictEqual((await finish(id, key, { answers: before(key) })).status, 200);
    assert.strictEqual(fake.state.level_attempts.at(-1).total, total);
  }
  assert.strictEqual((await call('GET', '/api/player', { id })).data.levels['4'].passed, true);
});

// The scores table in Supabase files Level 4 under 3a.
test('the merged level is saved under a name the scores table accepts', async () => {
  const id = await signup('Ila');
  assert.strictEqual((await finish(id, '4')).data.attempt_no, 1);
  assert.strictEqual((await finish(id, '4')).data.attempt_no, 2);
  assert.ok(fake.state.level_attempts.every(a => a.level !== '4'));
  const { data } = await call('GET', '/api/player', { id });
  assert.deepStrictEqual(Object.keys(data.levels), ['4']);
  assert.strictEqual(data.levels['4'].attempts, 2);
});

test('progress from the old Parts A and B carries over', async () => {
  const id = await signup('Jai');
  const part = key => Object.fromEntries(content.oldPart(key).questions.map(q => [q.id, q.correct]));
  await finish(id, '3a', { answers: part('3a') });
  let l4 = (await call('GET', '/api/player', { id })).data.levels['4'];
  assert.deepStrictEqual(l4, { attempts: 1, best: 0, points: 175, passed: false }); // half the level is not a pass
  await finish(id, '3b', { answers: part('3b') });
  l4 = (await call('GET', '/api/player', { id })).data.levels['4'];
  assert.deepStrictEqual(l4, { attempts: 1, best: 100, points: 350, passed: true });
});

test('bad requests are refused', async () => {
  const id = await signup('Farah');
  assert.strictEqual((await finish(id, '5', { answers: {} }).catch(e => e)).status, 400);
  assert.strictEqual((await finish(id, '3', { answers: {} })).status, 400);
  assert.strictEqual((await finish(id, '1', { answers: { Q1: 'A' } })).status, 400);
  assert.strictEqual((await finish(crypto.randomUUID(), '1')).status, 401);
  assert.strictEqual((await call('GET', '/api/leaderboard?tab=9')).status, 400);
});

test('before the SQL is run, the app is told setup is needed', async () => {
  const id = await signup('Gita');
  fake.state.tables = false;
  const r = await finish(id, '1');
  fake.state.tables = true;
  assert.strictEqual(r.status, 503);
  assert.strictEqual(r.data.code, 'setup_needed');
});

test('a wrong password is refused and never changes the account', async () => {
  const id = await signup('Hari');
  const login = (student_name, password) => call('POST', '/api/auth/login', { body: { student_name, password } });
  assert.strictEqual((await login('Hari', 'wrong-password')).status, 401);
  assert.strictEqual((await login('Hari', 'wrong-password')).status, 401); // still refused the second time
  assert.strictEqual((await login('Nobody', 'secret1')).status, 401);
  const ok = await login('Hari', 'secret1');
  assert.strictEqual(ok.status, 200);
  assert.strictEqual(ok.data.student_id, id);
});

test('without a key the server stops with a clear message', () => {
  const { execFileSync } = require('node:child_process');
  const out = execFileSync(process.execPath, ['-e', `
    const res = { setHeader() {}, status(c) { this.c = c; return this; }, json(d) { console.log(this.c, d.error); } };
    require('./api/index.js')({ method: 'GET', url: '/api/leaderboard', headers: {} }, res);`],
  { cwd: require('node:path').join(__dirname, '..'), env: { PATH: process.env.PATH }, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
  assert.match(out, /^500 The server is not set up yet/);
});

test('no secret key is written in the code', () => {
  const fs = require('node:fs');
  for (const f of ['api/index.js', 'server.js', 'public/api-client.js', 'public/app.js', '.env.example']) {
    assert.doesNotMatch(fs.readFileSync(require('node:path').join(__dirname, '..', f), 'utf8'), /eyJ[\w-]{20,}|sb_secret_\w{8,}/, f);
  }
});
