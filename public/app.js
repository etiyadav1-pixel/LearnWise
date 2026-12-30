/* The screens and the game flow. Rules are in game-rules.js, words in content.js, look in styles.css. */
(function (LW) {
  'use strict';

  var config = LW.config, rules = LW.rules, content = LW.content, api = LW.api;
  var top = document.getElementById('top');
  var main = document.getElementById('main');
  var dialog = document.getElementById('leave-dialog');

  var player = null;      // progress from the server
  var run = null;         // the level being played
  var result = null;      // the last finished level
  var board = { tab: 'overall' };
  var screen = '';
  var shownPage = '';     // screen plus question number, to know when the page really changes

  // ---------- Small helpers ----------

  function esc(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  function num(n) { return Number(n).toLocaleString('en-IN'); }
  function $(selector) { return main.querySelector(selector); }

  var ICONS = {
    arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
    close: '<path d="M5 5l14 14M19 5L5 19"/>',
    clock: '<circle cx="12" cy="13" r="8"/><path d="M12 8v5l3 2M9 2h6"/>',
    star: '<path d="M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z"/>',
    flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2.5-6.5C10 9 11 7 12 3z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    check: '<path d="M4 13l5 5L20 6"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9zM17 9c1.5 2 1.5 4 0 6"/>',
    mute: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l4 6M21 9l-4 6"/>'
  };
  function icon(name) { return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[name] + '</svg>'; }

  // ---------- Sounds ----------

  var soundOn = api.read('learnwise_audio', 'on') !== 'off';
  var audio = null;
  function openAudio() {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  }
  // A soft page-turn swish made from filtered noise, so there is no sound file to load.
  function paperSound() {
    if (!soundOn) return;
    try {
      openAudio();
      var length = 0.34, t = audio.currentTime;
      var buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * length), audio.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      var noise = audio.createBufferSource(), filter = audio.createBiquadFilter(), g = audio.createGain();
      noise.buffer = buffer;
      filter.type = 'bandpass';
      filter.Q.value = 0.8;
      filter.frequency.setValueAtTime(1400, t);
      filter.frequency.exponentialRampToValueAtTime(4200, t + length * 0.6);
      filter.frequency.exponentialRampToValueAtTime(2000, t + length);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.09, t + length * 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, t + length);
      noise.connect(filter).connect(g).connect(audio.destination);
      noise.start(t);
    } catch (e) { /* no sound available */ }
  }
  function beep(notes) {
    if (!soundOn) return;
    try {
      openAudio();
      notes.forEach(function (freq, i) {
        var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.09;
        o.type = 'triangle';
        o.frequency.value = freq;
        g.gain.setValueAtTime(0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        o.connect(g).connect(audio.destination);
        o.start(t);
        o.stop(t + 0.24);
      });
    } catch (e) { /* no sound available */ }
  }

  // ---------- Progress ----------

  var ORDER = content.levels.map(function (l) { return l.key; });

  // Server progress plus anything finished on this device that is still waiting to be saved.
  function progress() {
    var p = JSON.parse(JSON.stringify(player || { daily_streak: 0, total_points: 0, levels: {} }));
    api.pending().forEach(function (item) {
      var g = rules.gradeLevel(content.byKey(item.level), item.answers, attemptsOf(p, item.level) + 1);
      var l = p.levels[item.level] = p.levels[item.level] || { attempts: 0, best: 0, points: 0, passed: false };
      l.attempts += 1;
      l.best = Math.max(l.best, g.percentage);
      l.points += g.points;
      l.passed = l.passed || g.passed;
      p.total_points += g.points;
    });
    return p;
  }
  function attemptsOf(p, key) { return p.levels[key] ? p.levels[key].attempts : 0; }
  function isOpen(p, key) {
    var i = ORDER.indexOf(key);
    return i === 0 || Boolean(p.levels[ORDER[i - 1]] && p.levels[ORDER[i - 1]].passed) || Boolean(p.levels[key]);
  }
  function setPlayer(data) {
    player = data;
    api.write('learnwise_player_' + api.session.id, JSON.stringify(data));
  }
  function loadCachedPlayer() {
    try { player = JSON.parse(api.read('learnwise_player_' + api.session.id, 'null')); } catch (e) { player = null; }
  }

  // Save anything waiting, then fetch fresh progress. Resolves to the saved replies.
  async function sync() {
    var saved = await api.savePending();
    var id = api.session.id;
    var data = await api.player();
    if (id === api.session.id) setPlayer(data);
    return saved;
  }

  function saveMessage(error) {
    if (error.code === 'setup_needed') return 'Your result is safe on this device. It will join the leaderboard once the scores database is set up.';
    return 'Your result is safe on this device. We will save it when you are back online.';
  }

  // ---------- Header ----------

  function brand() {
    return '<a class="brand" href="#home"><span class="brand-mark">' + LW.mascotHead() + '</span>' +
      '<span class="brand-name">' + esc(config.brand) + '</span></a>';
  }

  function renderNav() {
    var links = [['home', 'Home'], ['about', 'About'], ['leaderboard', 'Leaderboard']];
    if (api.session.id) links.splice(1, 0, ['levels', 'Levels']);
    top.className = 'nav';
    top.innerHTML = brand() +
      '<nav aria-label="Main">' + links.map(function (l) {
        return '<a class="nav-pill" href="#' + l[0] + '"' + (screen === l[0] ? ' aria-current="page"' : '') + '>' + l[1] + '</a>';
      }).join('') + '</nav>' +
      (api.session.id
        ? '<button type="button" class="btn-outline" data-logout>' + icon('user') + 'Log out</button>'
        : '<a class="btn-outline" href="#login">' + icon('user') + 'Log in</a>');
  }

  function livePoints() { return Math.round(run.points * rules.attemptMultiplier(run.attemptNo)); }

  function renderHud() {
    var total = run.level.questions.length;
    var asking = run.phase === 'question';
    top.className = 'hud';
    top.innerHTML =
      '<button type="button" class="icon-btn" data-ask-leave aria-label="Leave this level">' + icon('close') + '</button>' +
      '<div class="hud-progress"><span>' + esc(run.level.name) + ' · ' + (run.index + 1) + ' of ' + total + '</span>' +
      '<div class="bar"><i style="width:' + ((run.index + (asking ? 0 : 1)) / total) * 100 + '%"></i></div></div>' +
      '<button type="button" class="icon-btn" data-sound aria-pressed="' + soundOn + '" aria-label="Sound">' + icon(soundOn ? 'sound' : 'mute') + '</button>' +
      '<div class="hud-stats">' +
      (asking ? '<span class="chip chip-time" id="timer" role="timer">' + icon('clock') + '<b></b></span>' : '') +
      '<span class="chip chip-combo' + (run.combo > 1 ? ' hot' : '') + '">' + icon('flame') + 'Combo <b>' + run.combo + '</b></span>' +
      '<span class="chip">' + icon('star') + '<b>' + num(livePoints()) + '</b> points</span></div>';
  }

  // ---------- Screens outside a level ----------

  // Draws a screen. Turns the page if it is a different one, and returns how long the turn takes in ms.
  function show(name, html) {
    var page = name + (run ? run.index : ''), turnMs = 0;
    if (shownPage && page !== shownPage) {
      turnMs = LW.turnPage();
      // Sound only where the mute button is: in a level, and on the way to its results.
      if (run || name === 'results') paperSound();
    }
    shownPage = page;
    screen = name;
    main.className = 'screen screen-' + name;
    main.innerHTML = html;
    if (run) renderHud(); else renderNav();
    window.scrollTo(0, 0);
    var title = main.querySelector('h1');
    document.title = (title && name !== 'home' ? title.textContent + ' · ' : '') + config.brand;
    main.focus({ preventScroll: true });
    return turnMs;
  }

  function renderHome() {
    show('home',
      '<div class="hero"><div>' +
      '<h1>Learn the Language of <span class="marker">Digital Marketing.</span></h1>' +
      '<p class="lede">A fun, quiz-based platform to build, test and apply your digital marketing skills.</p>' +
      '<a class="btn-primary big" href="#' + (api.session.id ? 'levels' : 'login') + '">Start Learning ' + icon('arrow') + '</a>' +
      '</div><div class="hero-art">' + LW.heroScene() + '</div></div>');
  }

  function renderAbout() {
    show('about',
      '<div class="split"><div><h1>About ' + esc(config.brand) + '</h1>' +
      '<p class="lede">' + esc(config.brand) + ' helps you learn what ad numbers mean, then use them.</p>' +
      '<h2>Who it is for</h2><p>Students and anyone starting out in digital marketing. You do not need any experience.</p>' +
      '<h2>How it works</h2><ul class="ticks">' +
      '<li>Answer each question before the timer runs out.</li>' +
      '<li>A right answer earns ' + config.basePoints + ' points. Each one in a row adds ' + config.comboStep + ' more.</li>' +
      '<li>After every question you see why the answer is right.</li>' +
      '<li>Score ' + config.unlockPercent + '% to open the next level.</li>' +
      '<li>You can retake a level for ' + config.attemptMultipliers[1] * 100 + '% of the points, then ' + config.attemptMultipliers[2] * 100 + '% after that.</li>' +
      '<li>Finish a level each day to grow your daily streak.</li></ul></div>' +
      '<div class="side-mascot">' + LW.mascot('happy') + '</div></div>');
  }

  function renderLogin(mode) {
    var signup = mode === 'signup';
    show('login',
      '<div class="split"><form class="card auth" novalidate>' +
      '<h1>' + (signup ? 'Create your account' : 'Welcome back') + '</h1>' +
      '<label for="username">Username</label><input id="username" name="username" autocomplete="username" autocapitalize="none" maxlength="40" required>' +
      '<label for="password">Password</label><input id="password" name="password" type="password" minlength="6" autocomplete="' + (signup ? 'new-password' : 'current-password') + '" required>' +
      (signup ? '<p class="hint">Use at least 6 characters. Your username is shown on the leaderboard.</p>' : '') +
      '<p class="error" role="alert"></p>' +
      '<button class="btn-primary" type="submit">' + (signup ? 'Sign up' : 'Log in') + '</button>' +
      '<p>' + (signup ? 'Already have an account?' : 'New here?') +
      ' <button type="button" class="link" data-mode="' + (signup ? 'login' : 'signup') + '">' + (signup ? 'Log in' : 'Sign up') + '</button></p>' +
      '</form><div class="side-mascot">' + LW.mascot('cool') + '</div></div>');

    $('[data-mode]').onclick = function () { renderLogin(this.dataset.mode); };
    $('form').onsubmit = async function (event) {
      event.preventDefault();
      var form = this, error = $('.error'), button = $('[type=submit]');
      var name = form.username.value.trim(), password = form.password.value;
      error.textContent = '';
      if (!name) { error.textContent = 'Please enter a username.'; form.username.focus(); return; }
      if (password.trim().length < 6) { error.textContent = 'Your password needs at least 6 characters.'; form.password.focus(); return; }
      button.disabled = true;
      try {
        await (signup ? api.signup(name, password) : api.login(name, password));
        loadCachedPlayer();
        location.hash = '#levels';
      } catch (e) {
        error.textContent = e.message;
        button.disabled = false;
      }
    };
  }

  function levelButton(p, key) {
    var level = content.byKey(key), info = p.levels[key], open = isOpen(p, key), tries = attemptsOf(p, key);
    if (!open) return '<span class="locked">' + icon('lock') + 'Score ' + config.unlockPercent + '% in ' + esc(content.levels[ORDER.indexOf(key) - 1].name) + ' to open</span>';
    return (tries ? '<span class="best">Best ' + info.best + '% · ' + num(info.points) + ' points</span>' : (info ? '<span class="best">Passed before</span>' : '')) +
      '<button type="button" class="' + (info && info.passed ? 'btn-outline' : 'btn-primary') + '" data-play="' + key + '" aria-label="' +
      (tries ? 'Retake ' : 'Start ') + esc(level.name) + '">' + (tries ? 'Retake' : 'Start') + '</button>';
  }

  function renderLevels() {
    if (!api.session.id) { location.replace('#login'); return; }
    draw('');
    sync().then(function () { if (screen === 'levels' && !run) draw(''); }).catch(function (e) {
      if (e.code === 'login_needed') { api.logout(); player = null; location.hash = '#login'; return; }
      if (screen !== 'levels' || run) return;
      draw(e.code === 'setup_needed' ? 'Points and streaks are not switched on yet. You can still play, and results are kept on this device.' : e.message);
    });

    function draw(message) {
      var p = progress();
      var stops = [1, 2, 3].map(function (n) {
        var parts = content.levels.filter(function (l) { return l.level === n; });
        var done = parts.every(function (l) { return p.levels[l.key] && p.levels[l.key].passed; });
        return '<li class="stop' + (done ? ' done' : isOpen(p, parts[0].key) ? ' open' : '') + '"><span class="stop-num">' + (done ? icon('check') : n) + '</span>' +
          '<div class="card">' + (parts.length > 1 ? '<h2>Level ' + n + '</h2>' : '') + parts.map(function (l) {
            return '<section class="part"><div>' + (parts.length > 1 ? '<h3>' + esc(l.name.split(' · ')[1]) + ': ' + esc(l.title) + '</h3>' : '<h2>Level ' + n + ': ' + esc(l.title) + '</h2>') +
              '<p>' + esc(l.blurb) + ' ' + l.questions.length + ' questions, ' + config.timers[l.key] + ' seconds each.</p></div><div class="part-action">' + levelButton(p, l.key) + '</div></section>';
          }).join('') + '</div></li>';
      }).join('');
      show('levels',
        '<div class="levels-head"><h1>Hi, ' + esc(api.session.name || 'there') + '!</h1><div class="chips">' +
        '<span class="chip">' + icon('flame') + '<b>' + p.daily_streak + '</b> day streak</span>' +
        '<span class="chip">' + icon('star') + '<b>' + num(p.total_points) + '</b> points</span></div></div>' +
        (message ? '<p class="notice" role="status">' + esc(message) + '</p>' : '') +
        '<ol class="path">' + stops + '<li class="stop"><span class="stop-num">4</span><div class="card"><h2>Level 4</h2><p>Coming soon.</p></div></li></ol>');
    }
  }

  // ---------- Leaderboard ----------

  var TABS = [['1', 'Level 1'], ['2', 'Level 2'], ['3', 'Level 3'], ['overall', 'Overall']];

  function renderLeaderboard() {
    show('leaderboard',
      '<h1>Leaderboard</h1><div class="tabs" role="tablist" aria-label="Leaderboard">' + TABS.map(function (t) {
        var on = t[0] === board.tab;
        return '<button type="button" role="tab" id="tab-' + t[0] + '" aria-controls="board" aria-selected="' + on + '" tabindex="' + (on ? 0 : -1) + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</div><div id="board" role="tabpanel" aria-labelledby="tab-' + board.tab + '"><p class="muted">Loading…</p></div>');
    loadBoard();
  }

  async function loadBoard() {
    var tab = board.tab, html;
    try {
      if (api.session.id) await api.savePending().catch(function () { /* still show the board */ });
      var data = await api.leaderboard(tab);
      html = (data.me
        ? '<p class="my-rank"><span class="rank">#' + data.me.rank + '</span><span>You, ' + esc(data.me.name) + '</span><b>' + num(data.me.points) + ' points</b></p>'
        : '<p class="notice">Your own rank shows here when you <a href="#login">log in</a>.</p>') +
        (data.rows.length
          ? '<ol class="board">' + data.rows.map(function (r) {
            return '<li class="' + (r.is_me ? 'me' : '') + '"><span class="rank">' + r.rank + '</span><span class="who">' + esc(r.name) + (r.is_me ? ' (you)' : '') + '</span><b>' + num(r.points) + '</b></li>';
          }).join('') + '</ol>'
          : '<div class="empty">' + LW.mascot('think') + '<p>No points here yet. Finish a level to be the first.</p></div>');
    } catch (e) {
      if (e.code === 'login_needed') { api.logout(); player = null; renderNav(); if (screen === 'leaderboard') loadBoard(); return; }
      html = '<div class="empty">' + LW.mascot('oops') + '<p>' +
        esc(e.code === 'setup_needed' ? 'The leaderboard is not switched on yet.' : e.message) + '</p></div>';
    }
    if (screen === 'leaderboard' && board.tab === tab) $('#board').innerHTML = html;
  }

  function pickTab(tab, focus) {
    board.tab = tab;
    renderLeaderboard();
    if (focus) document.getElementById('tab-' + tab).focus();
  }

  // ---------- Playing a level ----------

  function startLevel(key) {
    var p = progress();
    if (!api.session.id || !isOpen(p, key)) return;
    run = {
      level: content.byKey(key), attemptNo: attemptsOf(p, key) + 1,
      index: 0, phase: 'question', answers: {}, combo: 0, points: 0
    };
    result = null;
    if (location.hash === '#play') askQuestion(); else location.hash = '#play';
  }

  function question() { return run.level.questions[run.index]; }

  function optionList(item, name) {
    return ['A', 'B', 'C', 'D'].map(function (key) {
      return '<label class="option" data-key="' + key + '"><input type="radio" name="' + name + '" value="' + key + '"><span class="letter">' + key + '</span><span>' + esc(item.options[key]) + '</span></label>';
    }).join('');
  }

  function askQuestion() {
    run.phase = 'question';
    var q = question();
    var share = rules.attemptMultiplier(run.attemptNo);
    var turnMs = show('question',
      '<div class="question-layout"><form class="question" novalidate><fieldset><legend><h1>' + esc(q.question) + '</h1></legend>' +
      '<div class="options">' + optionList(q, 'answer') + '</div></fieldset>' +
      '<div id="feedback" role="status"></div>' +
      '<button class="btn-primary" type="submit" disabled>Submit</button></form>' +
      '<div class="side-mascot"><div id="face">' + LW.mascot('think') + '</div><p class="worth">Worth ' +
      Math.round(rules.questionPoints(run.combo) * share) + ' points' + (share < 1 ? ' (retake)' : '') + '</p></div></div>');

    var form = $('form');
    form.onchange = function () { form.querySelector('[type=submit]').disabled = false; };
    form.onsubmit = function (event) {
      event.preventDefault();
      if (run.phase !== 'question') { explain(); return; }
      var picked = form.querySelector('input:checked');
      if (picked) answer(picked.value);
    };
    startTimer(config.timers[run.level.key], turnMs);
  }

  // The clock starts once the page has finished turning, so the learner always gets the full time.
  function startTimer(seconds, waitMs) {
    clearInterval(run.timer);
    var end = Date.now() + waitMs + seconds * 1000, playing = run;
    function tick() {
      if (run !== playing) { clearInterval(playing.timer); return; }
      var left = Math.min(seconds, Math.max(0, Math.ceil((end - Date.now()) / 1000)));
      var el = document.getElementById('timer');
      if (el) {
        el.querySelector('b').textContent = left + 's';
        el.classList.toggle('low', left <= 5);
      }
      if (Date.now() >= end) answer(null);
    }
    run.timer = setInterval(tick, 200);
    tick();
  }

  // choice is null when time ran out.
  function answer(choice) {
    clearInterval(run.timer);
    var q = question(), ok = choice === q.correct;
    var share = rules.attemptMultiplier(run.attemptNo), before = livePoints();
    run.answers[q.id] = choice;
    run.phase = 'feedback';
    run.wasRight = ok;
    if (ok) { run.points += rules.questionPoints(run.combo); run.combo += 1; } else { run.combo = 0; }

    main.querySelectorAll('.option').forEach(function (el) {
      el.querySelector('input').disabled = true;
      if (el.dataset.key === q.correct) { el.classList.add('right'); el.insertAdjacentHTML('beforeend', '<span class="tag">Right answer</span>'); }
      else if (el.dataset.key === choice) { el.classList.add('wrong'); el.insertAdjacentHTML('beforeend', '<span class="tag">Your answer</span>'); }
    });
    var text = ok
      ? '<b>Correct!</b> +' + (livePoints() - before) + ' points' + (run.combo > 1 ? '. That is ' + run.combo + ' in a row.' : '.')
      : '<b>' + (choice ? 'Not quite.' : "Time's up.") + '</b> The answer is ' + q.correct + '. Your combo starts again.';
    $('#feedback').innerHTML = '<p class="feedback ' + (ok ? 'good' : 'bad') + '">' + text + '</p>';
    $('#face').innerHTML = LW.mascot(ok ? 'happy' : 'oops');
    $('.worth').hidden = true;
    var button = $('[type=submit]');
    button.disabled = false;
    button.innerHTML = 'See why ' + icon('arrow');
    button.focus({ preventScroll: true });
    renderHud();
    if (window.innerWidth < 760) button.scrollIntoView({ block: 'end', behavior: 'smooth' });
    beep(ok ? [523, 659, 784] : [220, 175]);
  }

  var FUNNEL = [['spend', 'Spend'], ['impressions', 'Impressions'], ['clicks', 'Clicks'], ['conversions', 'Conversions']];

  // Gems stand for impressions: yellow, red, blue, green.
  var GEMS = ['#FFD21F', '#F0533F', '#3E8EED', '#4DB848'];
  function gem(x, y, r, i) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + GEMS[i % 4] + '" stroke="#0E1B3D" stroke-width="1.5"/>' +
      '<circle cx="' + (x - r * 0.3) + '" cy="' + (y - r * 0.35) + '" r="' + r * 0.25 + '" fill="#FFF" opacity=".8"/>';
  }
  function phoneWithGem(i) {
    return '<svg viewBox="0 0 48 106" aria-hidden="true"><rect x="3" y="2" width="42" height="74" rx="7" fill="#FFF" stroke="#0E1B3D" stroke-width="2.5"/>' +
      '<path d="M20 8h8" stroke="#0E1B3D" stroke-width="2" stroke-linecap="round"/>' +
      '<rect x="8" y="14" width="32" height="34" rx="3" fill="#B9E3E5"/><text x="24" y="36" text-anchor="middle" font-size="14" font-weight="800" fill="#0E1B3D">Ad</text>' +
      '<path d="M10 54h20" stroke="#8A92A3" stroke-width="2.5" stroke-linecap="round"/><rect x="8" y="60" width="32" height="9" rx="4.5" fill="#2F8389"/>' +
      gem(24, 93, 10, i) + '</svg>';
  }
  function bagOfGems(tag, price) {
    var gems = '', n = 0;
    for (var row = 0; row < 7; row++) {
      for (var x = 34 + (row % 2) * 7.5; x <= 146; x += 15) {
        var y = 152 - row * 13;
        if (Math.pow((x - 90) / 59, 2) + Math.pow((y - 116) / 45, 2) <= 1) gems += gem(x, y, 7.5, n++ * 3 + row);
      }
    }
    return '<svg class="bag" viewBox="0 0 240 170" role="img" aria-label="' + esc('A bag of coloured gems. Tag: ' + tag + '. Price: ' + price) + '">' +
      '<path d="M68 48C22 72 4 164 46 164H134C176 164 158 72 112 48Z" fill="#E3F4F4"/>' + gems +
      '<path d="M68 48C22 72 4 164 46 164H134C176 164 158 72 112 48Z" fill="none" stroke="#0E1B3D" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M68 42L56 16Q68 24 78 14Q90 24 102 14Q112 24 124 16L112 42Z" fill="#B9E3E5" stroke="#0E1B3D" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="62" y="40" width="56" height="10" rx="5" fill="#2F8389" stroke="#0E1B3D" stroke-width="2.5"/>' +
      '<path d="M118 45Q132 44 142 36M118 46Q150 54 164 88" fill="none" stroke="#0E1B3D" stroke-width="2"/>' +
      '<rect x="140" y="20" width="96" height="30" rx="7" fill="#FFF" stroke="#0E1B3D" stroke-width="2.5"/><text x="188" y="41" text-anchor="middle" font-size="16" font-weight="800" fill="#0E1B3D">' + esc(tag) + '</text>' +
      '<path d="M156 104L170 86H232V122H170Z" fill="#FFE23D" stroke="#0E1B3D" stroke-width="2.5" stroke-linejoin="round"/><circle cx="170" cy="104" r="3" fill="#FFF" stroke="#0E1B3D" stroke-width="1.5"/>' +
      '<text x="203" y="111" text-anchor="middle" font-size="21" font-weight="800" fill="#0E1B3D">' + esc(price) + '</text></svg>';
  }
  function gemSteps(v) {
    return '<ol class="gem-steps"><li><h2>' + esc(v.shown.title) + '</h2><div class="gem-art phones">' + [0, 1, 2, 3].map(phoneWithGem).join('') + '</div>' +
      '<p class="gem-label">' + esc(v.shown.label) + '</p><p class="gem-note">' + esc(v.shown.note) + '</p></li>' +
      '<li><h2>' + esc(v.pack.title) + '</h2><div class="gem-art">' + bagOfGems(v.pack.tag, v.pack.price) + '</div><p class="gem-label">' + esc(v.pack.label) + '</p></li>' +
      '<li><h2>' + esc(v.why.title) + '</h2><div class="gem-art"><p>' + esc(v.why.text) + '</p></div><p class="total">' + esc(v.why.formula) + '</p></li></ol>';
  }

  function visual(v) {
    if (v.type === 'gems') return gemSteps(v);
    if (v.type === 'funnel') {
      return '<figure class="funnel">' + (v.note ? '<figcaption>' + esc(v.note) + ':</figcaption>' : '') +
        FUNNEL.map(function (f, i) {
          var used = v[f[0]] !== undefined && v[f[0]] !== null;
          return '<div class="funnel-step' + (used ? '' : ' unused') + '" style="--i:' + i + '"><span>' + f[1] + '</span><b>' + (used ? esc(v[f[0]]) : 'not needed') + '</b></div>';
        }).join('') + '<p class="total" style="--i:4">' + esc(v.result) + '</p></figure>';
    }
    if (v.type === 'reach') {
      return '<div class="sum">' + [['reach', 'Reach'], ['frequency', 'Frequency'], ['impressions', 'Impressions']].map(function (f, i) {
        return (i ? '<i>' + (i === 1 ? '×' : '=') + '</i>' : '') + '<div class="' + (v.hot === f[0] ? 'hot' : '') + '"><b>' + esc(v[f[0]]) + '</b><span>' + f[1] + '</span></div>';
      }).join('') + '</div>';
    }
    var html;
    if (v.type === 'rows') {
      html = '<ul class="people">' + v.rows.map(function (r) {
        var tag = typeof r[2] === 'number' ? new Array(r[2] + 1).join('<i class="seen"></i>') : esc(r[2]);
        return '<li><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span><span class="count">' + tag + '</span></li>';
      }).join('') + '</ul>';
    } else if (v.type === 'formula') {
      html = '<div class="fraction"><b>' + esc(v.left) + '</b> = <span><i>' + esc(v.top) + '</i><i>' + esc(v.bottom) + '</i></span>' + (v.times ? ' × 100' : '') + '</div><p class="total">' + esc(v.example) + '</p>';
    } else if (v.type === 'steps') {
      html = '<ol class="flow">' + v.steps.map(function (s) { return '<li><b>' + esc(s[0]) + '</b><span>' + esc(s[1]) + '</span></li>'; }).join('') + '</ol>';
    } else {
      html = '<ul class="tiles">' + v.cards.map(function (c) { return '<li><b>' + esc(c[0]) + '</b><span>' + esc(c[1]) + '</span></li>'; }).join('') + '</ul>';
    }
    return html + (v.total ? '<p class="total">' + esc(v.total) + '</p>' : '');
  }

  function explain() {
    run.phase = 'explain';
    var q = question(), e = q.explain;
    var next = !run.wasRight ? 'Quick check' : nextLabel();
    show('explain',
      '<p class="kicker">Why the answer is ' + q.correct + '</p><h1>' + esc(e.title) + '</h1>' +
      (e.lead ? '<p class="lede">' + esc(e.lead) + '</p>' : '') +
      '<div class="explain-body' + (e.visual.type === 'gems' ? ' wide' : '') + '"><div class="visual">' + visual(e.visual) + '</div><div>' +
      (e.formula ? '<div class="working"><h2>Formula</h2>' + e.formula.map(function (f) { return '<p><b>' + esc(f) + '</b></p>'; }).join('') +
        '<h2>Working</h2>' + e.working.map(function (w) { return '<p>' + esc(w) + '</p>'; }).join('') + '</div>' : '') +
      '<div class="tip"><span class="tip-face">' + LW.mascotHead() + '</span><p>' + esc(e.tip) + '</p></div></div></div>' +
      '<button type="button" class="btn-primary" data-next>' + next + ' ' + icon('arrow') + '</button>');
    $('[data-next]').onclick = function () { if (run.wasRight) next_(); else quickCheck(); };
  }

  function activityIsNext() { return run.level.activityAfter === question().id; }
  function nextLabel() {
    if (activityIsNext()) return 'Next: user journey';
    return run.index + 1 < run.level.questions.length ? 'Next question' : 'See my results';
  }
  function next_() { if (activityIsNext()) activity(); else advance(); }
  function advance() {
    run.index += 1;
    if (run.index < run.level.questions.length) askQuestion(); else finish();
  }

  // Shown only after a wrong answer. No points, and no effect on combo or streak.
  function quickCheck() {
    run.phase = 'quick';
    var item = question().quick;
    show('quick',
      '<div class="question-layout"><form class="question" novalidate><p class="kicker">Quick check · just for practice, no points</p>' +
      '<fieldset><legend><h1>' + esc(item.question) + '</h1></legend><div class="options">' + optionList(item, 'quick') + '</div></fieldset>' +
      '<div id="feedback" role="status"></div><button class="btn-primary" type="submit" disabled>Check</button></form>' +
      '<div class="side-mascot"><div id="face">' + LW.mascot('think') + '</div></div></div>');
    var form = $('form'), button = $('[type=submit]'), done = false;
    form.onchange = function () { button.disabled = false; };
    form.onsubmit = function (event) {
      event.preventDefault();
      if (done) { next_(); return; }
      var picked = form.querySelector('input:checked');
      if (!picked) return;
      done = true;
      var ok = picked.value === item.correct;
      main.querySelectorAll('.option').forEach(function (el) {
        el.querySelector('input').disabled = true;
        if (el.dataset.key === item.correct) el.classList.add('right');
        else if (el.dataset.key === picked.value) el.classList.add('wrong');
      });
      $('#feedback').innerHTML = '<p class="feedback ' + (ok ? 'good' : 'bad') + '"><b>' + (ok ? 'You got it!' : 'Not this time.') + '</b> ' + esc(item.why) + '</p>';
      $('#face').innerHTML = LW.mascot(ok ? 'happy' : 'oops');
      button.innerHTML = nextLabel() + ' ' + icon('arrow');
      button.focus({ preventScroll: true });
      beep(ok ? [523, 659] : [220]);
    };
  }

  // Level 1: put the eight metrics in funnel order. No points.
  function activity() {
    run.phase = 'activity';
    var steps = content.journey, at = 0;
    var pool = steps.map(function (s) { return s[0]; }).sort(function () { return Math.random() - 0.5; });
    show('activity',
      '<p class="kicker">User journey · just for practice, no points</p><h1>Put the 8 metrics in order</h1>' +
      '<div class="journey"><div><div class="clue card" role="status"></div><div class="pool">' + pool.map(function (m) {
        return '<button type="button" class="btn-outline" data-metric="' + esc(m) + '">' + esc(m) + '</button>';
      }).join('') + '</div></div><ol class="slots">' + steps.map(function () { return '<li><span></span></li>'; }).join('') + '</ol></div>' +
      '<button type="button" class="btn-primary" data-next hidden>Next question ' + icon('arrow') + '</button>');

    var clue = $('.clue'), slots = main.querySelectorAll('.slots li');
    function showClue(prefix) {
      slots.forEach(function (li, i) { li.classList.toggle('now', i === at); });
      clue.innerHTML = '<b>Step ' + (at + 1) + ' of ' + steps.length + '</b><p>' + (prefix || '') + esc(steps[at][1]) + '</p>';
    }
    $('.pool').onclick = function (event) {
      var button = event.target.closest('[data-metric]');
      if (!button) return;
      if (button.dataset.metric !== steps[at][0]) {
        button.classList.remove('shake');
        void button.offsetWidth; // restart the shake
        button.classList.add('shake');
        showClue('<strong>Not ' + esc(button.dataset.metric) + '.</strong> ');
        beep([220]);
        return;
      }
      slots[at].classList.add('filled');
      slots[at].firstChild.textContent = steps[at][0];
      button.remove();
      at += 1;
      beep([523, 659]);
      if (at < steps.length) { showClue(); return; }
      slots.forEach(function (li) { li.classList.remove('now'); });
      clue.innerHTML = '<div class="clue-done">' + LW.mascot('happy') + '<p><b>That is the full journey!</b> Compare each step with the next to see where people drop off.</p></div>';
      var next = $('[data-next]');
      next.hidden = false;
      next.focus({ preventScroll: true });
      next.onclick = advance;
    };
    showClue();
  }

  // ---------- Results ----------

  function finish() {
    var finished = run, key = finished.level.key;
    clearInterval(finished.timer);
    result = {
      level: finished.level,
      attemptNo: finished.attemptNo,
      grade: rules.gradeLevel(finished.level, finished.answers, finished.attemptNo),
      status: 'Saving…'
    };
    var mine = result;
    var attemptKey = api.queueResult(key, finished.answers);
    run = null;
    location.hash = '#results';
    beep(mine.grade.passed ? [523, 659, 784, 1047] : [392, 440]);

    sync().then(function (saved) {
      var reply = saved[attemptKey];
      if (reply) { mine.attemptNo = reply.attempt_no; mine.grade.points = reply.points; }
      mine.status = '';
    }).catch(function (e) { mine.status = saveMessage(e); })
      .then(function () { if (screen === 'results' && result === mine) renderResults(); });
  }

  function topicList(title, className, topics, empty) {
    return '<section class="card ' + className + '"><h2>' + title + '</h2>' +
      (topics.length ? '<ul>' + topics.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '<p>' + empty + '</p>') + '</section>';
  }

  function renderResults() {
    if (!result) { location.replace('#levels'); return; }
    var g = result.grade, p = progress();
    var next = content.levels[ORDER.indexOf(result.level.key) + 1];
    show('results',
      '<div class="results-head">' + LW.mascot(g.passed ? 'happy' : 'think') + '<div><p class="kicker">' + esc(result.level.name) + ' · attempt ' + result.attemptNo + '</p>' +
      '<h1>' + (g.percentage === 100 ? 'Perfect score!' : g.passed ? 'You passed!' : 'Almost there') + '</h1>' +
      '<p>You got ' + g.correct + ' of ' + g.total + ' right.' + (g.passed ? '' : ' You need ' + config.unlockPercent + '%' + (next ? ' to open ' + esc(next.name) + '.' : ' to pass.')) + '</p></div></div>' +
      '<dl class="stats"><div><dt>Score</dt><dd>' + g.percentage + '%</dd></div><div><dt>Points</dt><dd>' + num(g.points) + '</dd></div>' +
      '<div><dt>Best combo</dt><dd>' + g.best_combo + '</dd></div><div><dt>Daily streak</dt><dd>' + plural(p.daily_streak, 'day') + '</dd></div></dl>' +
      (g.multiplier < 1 ? '<p class="muted">Retakes earn ' + g.multiplier * 100 + '% of the points.</p>' : '') +
      (result.status ? '<p class="notice" role="status">' + esc(result.status) + '</p>' : '') +
      '<div class="topics">' + topicList('Mastered', 'mastered', g.mastered, 'Nothing here yet. Your next try can change that.') +
      topicList('To work on', 'work-on', g.to_work_on, 'Nothing. You got everything right!') + '</div>' +
      '<div class="row">' +
      (next && (g.passed || isOpen(p, next.key)) ? '<button type="button" class="btn-primary" data-play="' + next.key + '">Next: ' + esc(next.name) + ' ' + icon('arrow') + '</button>' : '') +
      '<button type="button" class="' + (g.passed ? 'btn-outline' : 'btn-primary') + '" data-play="' + result.level.key + '">Retake</button>' +
      '<a class="btn-outline" href="#levels">All levels</a></div>');
  }

  // ---------- Moving between screens ----------

  var SCREENS = {
    home: renderHome, about: renderAbout, levels: renderLevels,
    leaderboard: renderLeaderboard, results: renderResults,
    login: function () { if (api.session.id) location.replace('#levels'); else renderLogin('login'); }
  };

  var leavingTo = '#levels';
  function askToLeave(target) {
    leavingTo = target;
    if (!dialog.open) dialog.showModal();
  }

  function route() {
    var name = location.hash.slice(1) || 'home';
    if (run) {
      if (name === 'play') { if (screen === 'levels' || screen === 'results') askQuestion(); return; }
      // Back button or a link pressed in the middle of a level: check first.
      history.pushState(null, '', '#play');
      askToLeave('#' + name);
      return;
    }
    if (name === 'play') { location.replace('#levels'); return; }
    (SCREENS[name] || renderHome)();
  }

  document.addEventListener('click', function (event) {
    var el = event.target.closest('button');
    if (!el) return;
    if (el.dataset.play) startLevel(el.dataset.play);
    else if (el.dataset.tab) pickTab(el.dataset.tab);
    else if ('askLeave' in el.dataset) askToLeave('#levels');
    else if ('stay' in el.dataset) dialog.close();
    else if ('leave' in el.dataset) {
      dialog.close();
      if (run) clearInterval(run.timer);
      run = null;
      location.hash = leavingTo;
    } else if ('sound' in el.dataset) {
      soundOn = !soundOn;
      api.write('learnwise_audio', soundOn ? 'on' : 'off');
      el.setAttribute('aria-pressed', soundOn);
      el.innerHTML = icon(soundOn ? 'sound' : 'mute');
    } else if ('logout' in el.dataset) {
      api.logout();
      player = result = null;
      if (screen === 'home') renderHome(); else location.hash = '#home';
    }
  });

  // Arrow keys move between leaderboard tabs.
  document.addEventListener('keydown', function (event) {
    if (!event.target.dataset || !event.target.dataset.tab) return;
    var step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    var i = TABS.findIndex(function (t) { return t[0] === board.tab; });
    pickTab(TABS[(i + step + TABS.length) % TABS.length][0], true);
  });

  window.addEventListener('hashchange', route);
  window.addEventListener('beforeunload', function (event) { if (run) event.preventDefault(); });
  window.addEventListener('online', function () { if (api.session.id) sync().catch(function () { /* try again later */ }); });

  if (api.session.id) loadCachedPlayer();
  route();
})(window.LW);
