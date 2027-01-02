/* Talks to the server, remembers who is logged in, and keeps unsaved results safe on this device. */
(function (LW) {
  'use strict';

  function read(key, fallback) {
    try { var v = localStorage.getItem(key); return v === null ? fallback : v; } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value); } catch (e) { /* storage is off */ }
  }

  // The learner's own calendar day, not the server's.
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.from(b, function (x) { return x.toString(16).padStart(2, '0'); }).join('');
    return h.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');
  }

  var session = {
    id: read('learnwise_student_id', null),
    name: read('learnwise_student_name', null)
  };

  async function request(method, path, body) {
    var headers = { 'Content-Type': 'application/json', 'X-Local-Date': today() };
    if (session.id) headers['X-Student-Id'] = session.id;
    var response;
    try {
      response = await fetch(path, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined });
    } catch (e) {
      throw Object.assign(new Error("Can't connect right now. Check your internet and try again."), { code: 'offline' });
    }
    var data = await response.json().catch(function () { return {}; });
    if (!response.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Please try again.'), { code: data.code, status: response.status });
    return data;
  }

  // Has anyone logged in on this device before? The saved progress counts too: it is older than the note itself.
  var KNOWN = 'learnwise_known_device';
  if (session.id) write(KNOWN, 'yes');
  function knownDevice() {
    if (read(KNOWN, null)) return true;
    try { return Object.keys(localStorage).some(function (key) { return /^learnwise_(player|story)_/.test(key); }); } catch (e) { return false; }
  }

  async function enter(kind, username, password) {
    var data = await request('POST', '/api/auth/' + kind, { student_name: username, password: password });
    session.id = data.student_id;
    session.name = data.student_name;
    write('learnwise_student_id', session.id);
    write('learnwise_student_name', session.name);
    write(KNOWN, 'yes');
  }

  function logout() {
    session.id = session.name = null;
    write('learnwise_student_id', null);
    write('learnwise_student_name', null);
  }

  // ---- Finished levels waiting to be saved ----
  function pendingKey() { return 'learnwise_pending_' + session.id; }
  function pending() {
    try { return JSON.parse(read(pendingKey(), '[]')); } catch (e) { return []; }
  }
  function setPending(list) { write(pendingKey(), list.length ? JSON.stringify(list) : null); }

  function queueResult(level, answers) {
    var item = { attempt_key: uuid(), level: level, answers: answers, local_date: today() };
    setPending(pending().concat(item));
    return item.attempt_key;
  }

  // Saves everything waiting, oldest first. Returns { attempt_key: serverReply }. Throws if one could not be saved.
  var saving = null;
  function savePending() {
    if (!saving) saving = run().finally(function () { saving = null; });
    return saving;
    async function run() {
      var owner = session.id, saved = {}, list;
      while (session.id === owner && (list = pending()).length) {
        try {
          saved[list[0].attempt_key] = await request('POST', '/api/complete-level', list[0]);
        } catch (e) {
          if (e.status !== 400) throw e; // 400 means it can never be saved, so do not let it block the rest
        }
        if (session.id !== owner) break;
        setPending(pending().filter(function (p) { return p.attempt_key !== list[0].attempt_key; }));
      }
      return saved;
    }
  }

  LW.api = {
    session: session,
    knownDevice: knownDevice,
    login: function (u, p) { return enter('login', u, p); },
    signup: function (u, p) { return enter('signup', u, p); },
    logout: logout,
    player: function () { return request('GET', '/api/player'); },
    leaderboard: function (tab) { return request('GET', '/api/leaderboard?tab=' + tab); },
    pending: pending,
    queueResult: queueResult,
    savePending: savePending,
    read: read,
    write: write
  };
})(window.LW);
