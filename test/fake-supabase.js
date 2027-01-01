// A tiny in-memory stand-in for Supabase, so tests never touch the real project.
// Covers only the calls api/index.js makes.
const http = require('http');
const crypto = require('crypto');

// The level names the scores table accepts: see supabase/002_level3_signals.sql.
const LEVELS = ['1', '2', '3', '3a', '3b'];

function createFakeSupabase({ tables = true } = {}) {
  const state = { users: [], level_attempts: [], player_stats: [], tables, levels: LEVELS };

  function leaderboard() {
    return state.player_stats.map(s => {
      const sum = levels => state.level_attempts
        .filter(a => a.student_id === s.student_id && levels.includes(a.level))
        .reduce((n, a) => n + a.points, 0);
      return {
        student_id: s.student_id, display_name: s.display_name,
        level1_points: sum(['1']), level2_points: sum(['2']), level3_points: sum(['3a', '3b']),
        total_points: sum(LEVELS), signals_points: sum(['3'])
      };
    });
  }

  const server = http.createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw) : {};
    const url = new URL(req.url, 'http://x');
    const send = (status, data, headers = {}) => {
      res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
      res.end(JSON.stringify(data));
    };

    if (url.pathname === '/auth/v1/admin/users' && req.method === 'POST') {
      if (state.users.some(u => u.email === body.email)) return send(422, { error_code: 'email_exists' });
      const user = { id: crypto.randomUUID(), email: body.email, password: body.password, user_metadata: body.user_metadata };
      state.users.push(user);
      return send(200, user);
    }
    if (url.pathname === '/auth/v1/admin/users') return send(200, { users: state.users });
    if (url.pathname.startsWith('/auth/v1/admin/users/')) {
      const user = state.users.find(u => u.id === url.pathname.split('/').pop());
      if (user && req.method === 'PUT') Object.assign(user, body);
      return user ? send(200, user) : send(404, {});
    }
    if (url.pathname === '/auth/v1/token') {
      const user = state.users.find(u => u.email === body.email && u.password === body.password);
      return user ? send(200, { user }) : send(400, {});
    }

    const table = url.pathname.replace('/rest/v1/', '');
    if (!state.tables) return send(404, { code: 'PGRST205' });
    if (req.method === 'POST' && table === 'level_attempts') {
      if (!state.levels.includes(body.level)) return send(400, { code: '23514' });
      const clash = state.level_attempts.some(a => a.attempt_key === body.attempt_key ||
        (a.student_id === body.student_id && a.level === body.level && a.attempt_no === body.attempt_no));
      if (clash) return send(409, { code: '23505' });
      state.level_attempts.push(body);
      return send(201, [body]);
    }
    if (req.method === 'POST' && table === 'player_stats') {
      const old = state.player_stats.find(s => s.student_id === body.student_id);
      if (old) Object.assign(old, body); else state.player_stats.push({ ...body });
      return send(201, []);
    }

    let rows = table === 'leaderboard_points' ? leaderboard() : state[table];
    if (!rows) return send(404, { code: 'PGRST205' });
    for (const [key, value] of url.searchParams) {
      if (value.startsWith('eq.')) rows = rows.filter(r => String(r[key]) === value.slice(3));
      if (value.startsWith('gt.')) rows = rows.filter(r => r[key] > Number(value.slice(3)));
    }
    const order = (url.searchParams.get('order') || '').split(',').filter(Boolean).map(o => o.split('.'));
    rows = [...rows].sort((a, b) => {
      for (const [key, dir] of order) {
        if (a[key] !== b[key]) return (a[key] < b[key] ? -1 : 1) * (dir === 'desc' ? -1 : 1);
      }
      return 0;
    });
    const count = rows.length;
    rows = rows.slice(0, Number(url.searchParams.get('limit')) || rows.length);
    send(200, rows, { 'Content-Range': `0-0/${count}` });
  });
  return { server, state };
}

module.exports = { createFakeSupabase };

// `node test/fake-supabase.js 5999` runs it on its own, for clicking through the app safely.
if (require.main === module) {
  const { server } = createFakeSupabase({ tables: process.argv[3] !== 'no-tables' });
  server.listen(Number(process.argv[2]) || 5999, '127.0.0.1', () => console.log('Fake Supabase is running'));
}
