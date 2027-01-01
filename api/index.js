/**
 * The app's API. Vercel runs this file directly; locally server.js passes /api/* to it.
 * Zero external dependencies. Uses native fetch built into Node 18+.
 */

const rules = require('../public/game-rules.js');
const content = require('../public/content.js');
const config = require('../public/config.js');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://crudeeqziwlsdhejyqwz.supabase.co';
// The secret key lives only in .env (locally) and in Vercel's Environment Variables (live). Never write it here.
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY;

function getEmailSlug(name) {
  let clean = (name || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '.');
  while (clean.includes('..')) {
    clean = clean.replace('..', '.');
  }
  clean = clean.replace(/^\.+|\.+$/g, '');
  if (!clean) clean = 'student';
  return `${clean}@learnwise.internal`;
}

// Older keys (eyJ...) are also sent as a Bearer token. Newer sb_secret_ keys go in apikey only.
const KEY_HEADERS = SUPABASE_KEY ? {
  'apikey': SUPABASE_KEY,
  ...(SUPABASE_KEY.startsWith('sb_') ? {} : { 'Authorization': `Bearer ${SUPABASE_KEY}` }),
  'Content-Type': 'application/json'
} : null;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Level 4 holds the questions that used to be Level 3, Parts A and B, so its points are in the level 3 column.
// The new Level 3 (Signals) has a column of its own, made by supabase/002_level3_signals.sql.
const POINT_COLUMNS = { '1': 'level1_points', '2': 'level2_points', '3': 'signals_points', '4': 'level3_points', overall: 'total_points' };

// The learner's own calendar date. Ignored if it is not within a day or so of the server's date.
function localDate(value) {
  const today = new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '') || Number.isNaN(Date.parse(value))) return today;
  return Math.abs(rules.daysBetween(today, value)) <= 1 ? value : null;
}

function httpError(status, message, code) {
  return Object.assign(new Error(message), { status, code });
}

// Talk to the Supabase tables created by supabase/001_points_streaks_leaderboard.sql.
async function db(path, options = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method: options.method || 'GET',
    headers: {
      ...KEY_HEADERS,
      ...(options.prefer ? { 'Prefer': options.prefer } : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { /* not JSON */ }
  if (!response.ok) {
    // No table, no column, or a level name the table does not accept yet: one of the files in supabase/ has not been run.
    if (data && ['PGRST205', '42P01', '42703', '23514'].includes(data.code)) {
      throw httpError(503, 'The points tables in Supabase are not ready yet.', 'setup_needed');
    }
    throw httpError(response.status === 409 ? 409 : 502, 'Could not reach the scores database.', data && data.code);
  }
  const range = response.headers.get('content-range') || '';
  return { rows: data || [], count: Number(range.split('/')[1]) || 0 };
}

async function getLearner(studentId) {
  if (!UUID.test(studentId || '')) throw httpError(401, 'Please log in again.', 'login_needed');
  const response = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${studentId}`, {
    headers: KEY_HEADERS
  });
  if (response.status === 404) throw httpError(401, 'Please log in again.', 'login_needed');
  if (!response.ok) throw httpError(502, 'Could not reach the accounts database.');
  const user = await response.json();
  return { id: user.id, name: (user.user_metadata || {}).student_name || 'Learner', meta: user.user_metadata || {} };
}

// Levels passed in the old version of the app stay passed.
function passedBefore(meta) {
  const passed = new Set((Array.isArray(meta.cleared_levels) ? meta.cleared_levels : [])
    .flatMap(l => (Number(l) === 3 ? ['3a', '3b'] : [String(l).replace('_', '').toLowerCase()])));
  Object.entries(meta.level_scores || {}).forEach(([key, score]) => {
    if (key !== '3' && score && Number(score.percentage) >= 75) passed.add(key.replace('_', '').toLowerCase());
  });
  if (passed.has('3a') && passed.has('3b')) passed.add('4');
  return content.playable.map(l => l.key).filter(key => passed.has(key));
}

// One learner's totals, plus their place on a leaderboard tab.
async function standing(learner, column) {
  const own = (await db(`leaderboard_points?student_id=eq.${learner.id}`)).rows[0] || {};
  const points = own[column] || 0;
  const ahead = await db(`leaderboard_points?select=student_id&${column}=gt.${points}&limit=1`, { prefer: 'count=exact' });
  return { name: learner.name, points, rank: ahead.count + 1 };
}

async function getPlayer(learner, today) {
  const [attempts, stats, overall] = await Promise.all([
    db(`level_attempts?student_id=eq.${learner.id}&select=level,percentage,points,total&limit=1000`),
    db(`player_stats?student_id=eq.${learner.id}`),
    standing(learner, 'total_points')
  ]);
  const levels = {};
  passedBefore(learner.meta).forEach(key => { levels[key] = { attempts: 0, best: 0, points: 0, passed: true }; });
  const parts = { '3a': 0, '3b': 0 }; // best score in each half of the old Level 3
  attempts.rows.forEach(a => {
    const key = a.level in parts ? '4' : a.level;
    const l = levels[key] || (levels[key] = { attempts: 0, best: 0, points: 0, passed: false });
    l.points += a.points;
    if (a.level !== '3b') l.attempts += 1; // the merged level is numbered along with 3a
    if (a.level in parts && a.total === content.oldPart(a.level).questions.length) {
      parts[a.level] = Math.max(parts[a.level], a.percentage);
      return;
    }
    l.best = Math.max(l.best, a.percentage);
    l.passed = l.passed || a.percentage >= config.unlockPercent;
  });
  if (parts['3a'] && parts['3b']) {
    levels['4'].best = Math.max(levels['4'].best, Math.floor((parts['3a'] + parts['3b']) / 2));
    levels['4'].passed = levels['4'].passed || Math.min(parts['3a'], parts['3b']) >= config.unlockPercent;
  }
  const s = stats.rows[0] || {};
  return {
    student_name: learner.name,
    daily_streak: rules.visibleStreak(s.daily_streak || 0, s.last_played_on, today),
    played_today: s.last_played_on === today,
    total_points: overall.points,
    rank: overall.rank,
    levels
  };
}

// Mark the answers here on the server, then store the attempt. Safe to repeat with the same attempt_key.
async function completeLevel(learner, body) {
  const level = content.byKey(body.level) || content.oldPart(body.level);
  if (!level || !level.questions.length) throw httpError(400, 'Unknown level.');
  if (!UUID.test(body.attempt_key || '')) throw httpError(400, 'attempt_key required.');
  const storedAs = level.storedAs || level.key; // the name the scores table knows it by
  const answers = body.answers || {};
  if (!rules.answeredQuestions(level, answers)) throw httpError(400, 'Every question needs an answer.');

  const find = () => db(`level_attempts?attempt_key=eq.${body.attempt_key}&student_id=eq.${learner.id}`);
  let row = (await find()).rows[0];
  for (let tries = 0; !row; tries++) {
    const previous = await db(`level_attempts?student_id=eq.${learner.id}&level=eq.${storedAs}&select=attempt_no&order=attempt_no.desc&limit=1`);
    const attemptNo = previous.rows.length ? previous.rows[0].attempt_no + 1 : 1;
    const g = rules.gradeLevel(level, answers, attemptNo);
    try {
      row = (await db('level_attempts', {
        method: 'POST',
        prefer: 'return=representation',
        body: {
          attempt_key: body.attempt_key, student_id: learner.id, level: storedAs, attempt_no: attemptNo,
          correct: g.correct, total: g.total, percentage: g.percentage,
          points: g.points + rules.chestBonus(g, body.attempt_key),
          best_combo: g.best_combo, mastered: g.mastered, to_work_on: g.to_work_on
        }
      })).rows[0];
    } catch (e) {
      // Two saves at the same moment: look again, then take the next attempt number.
      if (e.status !== 409 || tries >= 3) throw e;
      row = (await find()).rows[0];
    }
  }

  const old = (await db(`player_stats?student_id=eq.${learner.id}`)).rows[0] || {};
  const played = localDate(body.local_date);
  const next = played
    ? rules.nextStreak(old.daily_streak || 0, old.last_played_on, played)
    : { streak: old.daily_streak || 0, last: old.last_played_on || null };
  await db('player_stats?on_conflict=student_id', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates',
    body: {
      student_id: learner.id, display_name: learner.name, daily_streak: next.streak,
      best_daily_streak: Math.max(old.best_daily_streak || 0, next.streak),
      last_played_on: next.last, updated_at: new Date().toISOString()
    }
  });
  return { attempt_no: row.attempt_no, points: row.points };
}

module.exports = async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Student-Id, X-Local-Date');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Parse path
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  const viewDate = localDate(req.headers['x-local-date']) || new Date().toISOString().slice(0, 10);

  // Safe body parsing for Vercel
  let parsedBody = req.body || {};
  if (typeof parsedBody === 'string') {
    try { parsedBody = JSON.parse(parsedBody); } catch (e) { parsedBody = {}; }
  } else if (!req.body && req.method === 'POST') {
    try {
      const buffers = [];
      for await (const chunk of req) {
        buffers.push(chunk);
      }
      const raw = Buffer.concat(buffers).toString();
      if (raw) parsedBody = JSON.parse(raw);
    } catch (e) { parsedBody = {}; }
  }
  req.body = parsedBody;

  if (!KEY_HEADERS) {
    console.error('SUPABASE_SERVICE_ROLE_KEY is not set. Add it to .env, or to Environment Variables in Vercel.');
    return res.status(500).json({ error: 'The server is not set up yet. Please try again later.' });
  }


  try {
    // 1. SIGNUP
    if (req.method === 'POST' && pathname === '/api/auth/signup') {
      const { student_name, password } = req.body || {};
      const name = (student_name || '').trim();
      const pass = (password || '').trim();

      if (!name) {
        return res.status(400).json({ error: 'Please choose a username.' });
      }
      if (pass.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters.' });
      }

      const email = getEmailSlug(name);
      const signupRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
        method: 'POST',
        headers: KEY_HEADERS,
        body: JSON.stringify({
          email,
          password: pass,
          email_confirm: true,
          user_metadata: {
            student_name: name,
            total_xp: 0,
            best_score: 0,
            best_percentage: 0,
            best_streak: 0,
            total_attempts: 0,
            current_screen: 'screen-q1',
            attempts: []
          }
        })
      });

      const data = await signupRes.json();
      if (!signupRes.ok) {
        if (data.error_code === 'email_exists' || (data.msg && data.msg.includes('already been registered'))) {
          return res.status(400).json({ error: 'That username is taken. If it is yours, log in instead.' });
        }
        if (data.error_code === 'weak_password' || (data.msg && data.msg.includes('at least 6 characters'))) {
          return res.status(400).json({ error: 'Password must be at least 6 characters.' });
        }
        return res.status(400).json({ error: data.msg || 'Registration failed.' });
      }

      return res.status(200).json({
        student_id: data.id,
        student_name: name,
        progress: {
          current_screen: 'screen-q1',
          current_question: 1,
          total_xp: 0,
          best_score: 0,
          best_streak: 0,
          total_attempts: 0
        }
      });
    }

    // 2. LOGIN
    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const { student_name, password } = req.body || {};
      const name = (student_name || '').trim();
      const pass = (password || '').trim();

      if (!name || !pass) {
        return res.status(400).json({ error: 'Please enter your username and password.' });
      }

      const email = getEmailSlug(name);
      const loginRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password: pass })
      });

      const data = await loginRes.json();
      if (!loginRes.ok) {
        return res.status(401).json({ error: 'That username or password is not right. Try again, or sign up.' });
      }

      const user = data.user;
      const meta = user.user_metadata || {};
      return res.status(200).json({
        student_id: user.id,
        student_name: meta.student_name || name,
        progress: {
          current_screen: 'screen-q1',
          current_question: 1,
          total_xp: meta.total_xp || 0,
          best_score: meta.best_score || 0,
          best_streak: meta.best_streak || 0,
          total_attempts: meta.total_attempts || 0
        }
      });
    }

    // 3. FINISH A LEVEL: marks it, saves points, updates the daily streak
    if (req.method === 'POST' && pathname === '/api/complete-level') {
      const learner = await getLearner(req.headers['x-student-id']);
      const saved = await completeLevel(learner, req.body);
      const player = await getPlayer(learner, viewDate);
      return res.status(200).json({ ...saved, player });
    }

    // 4. ONE LEARNER'S PROGRESS
    if (req.method === 'GET' && pathname === '/api/player') {
      const learner = await getLearner(req.headers['x-student-id']);
      return res.status(200).json(await getPlayer(learner, viewDate));
    }

    // 5. LEADERBOARD: ?tab=1, 2, 3 or overall. Own place is included when logged in.
    if (req.method === 'GET' && pathname === '/api/leaderboard') {
      const column = POINT_COLUMNS[url.searchParams.get('tab') || 'overall'];
      if (!column) throw httpError(400, 'Unknown leaderboard tab.');
      const studentId = req.headers['x-student-id'];
      const [top, me] = await Promise.all([
        db(`leaderboard_points?${column}=gt.0&select=student_id,display_name,${column}&order=${column}.desc,display_name.asc&limit=50`),
        studentId ? getLearner(studentId).then(learner => standing(learner, column)) : null
      ]);
      let rank = 0;
      const rows = top.rows.map((r, i) => {
        if (i === 0 || r[column] !== top.rows[i - 1][column]) rank = i + 1; // equal points share a rank
        return { rank, name: r.display_name, points: r[column], is_me: r.student_id === studentId };
      });
      return res.status(200).json({ rows, me });
    }

    // 6. HEALTH
    if (req.method === 'GET' && pathname === '/api/health') {
      return res.status(200).json({
        status: 'ok',
        platform: 'vercel-serverless',
        supabase_configured: Boolean(SUPABASE_URL && SUPABASE_KEY),
        timestamp: new Date().toISOString()
      });
    }

    return res.status(404).json({ error: `Not found: ${pathname}` });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message, code: error.code });
    console.error('API Error:', error);
    return res.status(500).json({ error: error.message || 'Internal server error' });
  }
};

