/* The screens and the game flow. Rules are in game-rules.js, words in content.js and story.js, look in styles.css. */
(function (LW) {
  'use strict';

  var config = LW.config, rules = LW.rules, content = LW.content, api = LW.api;
  var top = document.getElementById('top');
  var main = document.getElementById('main');
  var dividers = document.getElementById('dividers');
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
  // Each note: [start, length, pitch, loudness, shape, pitch it slides to]. Times are in seconds.
  var SOUNDS = {
    ding: [[0, 0.35, 1175, 0.14, 'sine'], [0.07, 0.45, 1760, 0.12, 'sine'], [0.07, 0.25, 3520, 0.025, 'sine']],
    thud: [[0, 0.2, 190, 0.3, 'triangle', 70]],
    fanfare: [[0, 0.14, 523, 0.12, 'triangle'], [0.11, 0.14, 659, 0.12, 'triangle'], [0.22, 0.14, 784, 0.12, 'triangle'],
      [0.35, 0.6, 1047, 0.13, 'triangle'], [0.35, 0.6, 784, 0.07, 'triangle'], [0.35, 0.6, 659, 0.07, 'triangle']],
    chest: [[0, 0.12, 784, 0.1, 'sine'], [0.07, 0.12, 988, 0.1, 'sine'], [0.14, 0.12, 1319, 0.1, 'sine'], [0.21, 0.5, 1976, 0.1, 'sine']]
  };
  // Vibration in milliseconds: buzz, pause, buzz. Phones that cannot vibrate skip it.
  var BUZZ = { ding: 30, thud: [40, 60, 40], fanfare: [60, 40, 120] };
  function buzz(name) { if (BUZZ[name] && navigator.vibrate) navigator.vibrate(BUZZ[name]); }
  function play(name, still) {
    if (!soundOn) return; // mute turns off sound and vibration together
    if (!still) buzz(name);
    try {
      openAudio();
      SOUNDS[name].forEach(function (n) {
        var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + n[0], end = t + n[1];
        o.type = n[4];
        o.frequency.setValueAtTime(n[2], t);
        if (n[5]) o.frequency.exponentialRampToValueAtTime(n[5], end);
        g.gain.setValueAtTime(n[3], t);
        g.gain.exponentialRampToValueAtTime(0.001, end);
        o.connect(g).connect(audio.destination);
        o.start(t);
        o.stop(end + 0.02);
      });
    } catch (e) { /* no sound available */ }
  }
  // One recording for each kind of result, bigger for a better score. They are fetched when a level
  // starts, so they are ready in time. If one cannot play, the built-in fanfare plays instead.
  var clips = {}, playing = null;
  function resultSound(percentage) { return percentage === 100 ? 'perfect' : percentage >= 90 ? 'great' : 'good'; }
  function loadClip(name) {
    if (clips[name]) return clips[name];
    clips[name] = fetch('assets/sounds/' + name + '.m4a').then(function (reply) {
      if (!reply.ok) throw new Error('No sound file');
      return reply.arrayBuffer();
    }).then(function (bytes) {
      openAudio();
      return new Promise(function (done, failed) { audio.decodeAudioData(bytes, done, failed); });
    });
    clips[name].catch(function () { clips[name] = null; }); // try again next time
    return clips[name];
  }
  function celebrate(name) {
    if (!soundOn) return;
    buzz('fanfare');
    var asked = Date.now();
    function wanted() { return soundOn && screen === 'results' && Date.now() - asked < 1000; } // not muted, gone or too late
    loadClip(name).then(function (buffer) {
      if (!wanted()) return;
      openAudio();
      var volume = audio.createGain();
      volume.gain.value = 0.7;
      playing = audio.createBufferSource();
      playing.buffer = buffer;
      playing.connect(volume).connect(audio.destination);
      playing.start();
    }).catch(function () { if (wanted()) play('fanfare', true); });
  }
  function hush() {
    if (playing) playing.stop();
    playing = null;
  }
  function soundButton() {
    return '<button type="button" class="icon-btn" data-sound aria-pressed="' + soundOn + '" aria-label="Sound and vibration">' + icon(soundOn ? 'sound' : 'mute') + '</button>';
  }

  // ---------- Motion ----------

  // Counts a number up on the spot. Jumps straight there when the device asks for less motion.
  function countUp(el, from, to) {
    if (!el) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) { el.textContent = num(to); return; }
    var start = performance.now();
    requestAnimationFrame(function step(now) {
      var t = Math.min(1, Math.max(0, now - start) / 380);
      el.textContent = num(Math.round(from + (to - from) * t));
      if (t < 1) requestAnimationFrame(step);
    });
  }

  var PAPERS = ['#FFD21F', '#F0533F', '#3E8EED', '#4DB848', '#6CC3C7'];
  function lessMotion() { return matchMedia('(prefers-reduced-motion: reduce)').matches; }

  // Confetti rains from the top, with a few pieces popping off the mascot, then fades. It is drawn
  // over the page on its own canvas, lets taps through, and is gone after about 3 seconds.
  function confettiFall() {
    if (lessMotion() || document.hidden) return;
    var FALL = 2.5, FADE = 0.5; // seconds
    var sheet = document.createElement('canvas'), pen = sheet.getContext('2d');
    var w = innerWidth, h = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    var from = $('.results-head .mascot').getBoundingClientRect();
    var pull = h * 0.75; // gravity, so the fall takes the same time on any screen
    function spread(low, high) { return low + Math.random() * (high - low); }
    sheet.className = 'confetti-fall';
    sheet.setAttribute('aria-hidden', 'true');
    sheet.width = w * dpr;
    sheet.height = h * dpr;
    pen.scale(dpr, dpr);
    var total = w < 760 ? 90 : 150, bits = [];
    for (var i = 0; i < total; i++) {
      var pop = i % 6 === 0; // one in six comes from the mascot
      bits.push({
        x: pop ? from.left + from.width / 2 : spread(0, w), y: pop ? from.top + from.height * 0.4 : -14,
        vx: pop ? spread(-150, 190) : spread(-35, 35), vy: pop ? spread(-0.5, -0.2) * h : spread(0.02, 0.3) * h,
        wait: pop ? 0 : Math.pow(Math.random(), 1.6) * 0.9,
        turn: spread(0, 6.3), spin: spread(-4, 4), sway: spread(8, 22), beat: spread(2, 4), size: spread(7, 11),
        round: i % 4 === 0, color: PAPERS[i % PAPERS.length]
      });
    }
    document.body.append(sheet);
    var start = performance.now();
    requestAnimationFrame(function step(now) {
      var t = Math.max(0, now - start) / 1000;
      if (t > FALL + FADE || screen !== 'results') { sheet.remove(); return; }
      pen.clearRect(0, 0, w, h);
      pen.globalAlpha = Math.min(1, (FALL + FADE - t) / FADE);
      bits.forEach(function (b) {
        var age = t - b.wait;
        if (age < 0) return;
        pen.save();
        pen.translate(b.x + b.vx * age + Math.sin(age * b.beat) * b.sway, b.y + b.vy * age + pull * age * age / 2);
        pen.rotate(b.turn + b.spin * age);
        pen.fillStyle = b.color;
        pen.beginPath();
        if (b.round) pen.arc(0, 0, b.size / 2, 0, 6.3);
        else pen.rect(-b.size / 2, -b.size * 0.7, b.size, b.size * 1.4);
        pen.fill();
        pen.restore();
      });
      requestAnimationFrame(step);
    });
  }

  // A still burst around the heading, for devices that ask for less motion.
  function confetti() {
    var html = '';
    for (var i = 0; i < 48; i++) {
      var x = Math.random() * 97, y = Math.random() * 9 + (i % 4 < 2 ? 0 : 88); // along the top and the bottom
      if (i % 4 === 3) { x = Math.random() * 28; y = Math.random() * 90; }      // behind the mascot
      html += '<i style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%;--turn-by:' + Math.round(Math.random() * 360) +
        'deg;--c:' + PAPERS[i % PAPERS.length] + '"></i>';
    }
    return '<div class="confetti" aria-hidden="true">' + html + '</div>';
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
      var earned = g.points + rules.chestBonus(g, item.attempt_key);
      l.points += earned;
      l.passed = l.passed || g.passed;
      p.total_points += earned;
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
    return '<a class="brand" href="#home"><span class="brand-mark">' + LW.mascot('head') + '</span>' +
      '<span class="brand-name">' + esc(config.brand) + '</span></a>';
  }

  function renderNav() {
    top.className = 'nav';
    top.innerHTML = brand() +
      (api.session.id
        ? '<button type="button" class="btn-outline" data-logout>' + icon('user') + 'Log out</button>'
        : '<a class="btn-outline" href="#login">' + icon('user') + 'Log in</a>');
  }

  // The divider tabs on the right edge. They tuck in during a level and the story, so nobody taps one by accident.
  function markDividers() {
    var tucked = Boolean(run) || screen === 'story';
    dividers.classList.toggle('tucked', tucked);
    dividers.inert = tucked;
    dividers.querySelectorAll('a').forEach(function (tab) {
      if (tab.hash === '#' + screen) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
    });
  }

  function livePoints() { return Math.round(run.points * rules.attemptMultiplier(run.attemptNo)); }

  function renderHud() {
    var total = run.level.questions.length;
    var asking = run.phase === 'question';
    top.className = 'hud';
    top.innerHTML =
      '<button type="button" class="icon-btn" data-ask-leave aria-label="Leave this level">' + icon('close') + '</button>' +
      '<div class="hud-progress"><span><span class="word">' + esc(run.level.name) + ' · </span>' + (run.index + 1) + ' of ' + total + '</span>' +
      '<div class="bar"><i style="width:' + ((run.index + (asking ? 0 : 1)) / total) * 100 + '%"></i></div></div>' +
      soundButton() +
      '<div class="hud-stats">' +
      (asking ? '<span class="chip chip-time" id="timer" role="timer">' + icon('clock') + '<b></b></span>' : '') +
      '<span class="chip chip-combo' + (run.combo > 1 ? ' hot' : '') + '">' + icon('flame') + '<span class="word">Combo </span><b>' + run.combo + '</b></span>' +
      '<span class="chip">' + icon('star') + '<b id="xp">' + num(livePoints()) + '</b> XP</span></div>';
  }

  // ---------- Screens outside a level ----------

  // Which way a page turns. Screens later in this list come after the earlier ones.
  var PLACE = ['home', 'login', 'story', 'levels', 'about', 'leaderboard', 'question', 'results'];
  var here = 0;             // position in the browser history
  var historyMove = null;   // 'back' or 'forward' after the browser's own buttons, otherwise null
  function isBack(name) {
    if (run) return false; // starting and playing a level always goes forward
    if (name === 'story' && screen === 'story') return story.back;
    if (historyMove) return historyMove === 'back';
    if (name === 'story') return false;
    if (name === 'login') return false;
    var from = PLACE.indexOf(screen);
    return PLACE.indexOf(name) < (from < 0 ? PLACE.indexOf('question') : from); // the other quiz pages count as 'question'
  }
  // Numbers each history entry, so the browser's back button can be told apart from a link.
  function trackHistory() {
    var n = history.state && history.state.page;
    if (typeof n === 'number') {
      historyMove = n < here ? 'back' : n > here ? 'forward' : null;
      here = n;
    } else {
      historyMove = null;
      here += 1;
      history.replaceState({ page: here }, '');
    }
  }

  // Draws a screen. Turns the page if it is a different one, and returns how long the turn takes in ms.
  function show(name, html) {
    var page = name + (run ? run.index : name === 'story' ? story.page : ''), turnMs = 0;
    if (shownPage && page !== shownPage) {
      turnMs = LW.turnPage(isBack(name));
      paperSound();
    }
    // A redraw of the page already on show must not replay its entrance.
    main.className = 'screen screen-' + name + (page === shownPage ? ' again' : '');
    main.style.setProperty('--wait', turnMs + 'ms'); // entrances start once the page has turned
    shownPage = page;
    screen = name;
    main.innerHTML = html;
    if (run) renderHud(); else if (name === 'story') renderStoryTop(); else renderNav();
    markDividers();
    LW.fit();
    window.scrollTo(0, 0);
    var title = main.querySelector('h1');
    document.title = (title && name !== 'home' ? title.textContent + ' · ' : '') + config.brand;
    main.focus({ preventScroll: true });
    return turnMs;
  }

  // Turns to the next or previous part of a screen that does not fit in one go. See fit.js.
  function turnLeaf(step) {
    if (!LW.hasPart(step)) return false;
    LW.turnPage(step < 0);
    paperSound();
    LW.turnPart(step);
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
    return true;
  }
  function leafButtons() {
    return '<div class="leaves" hidden><button type="button" class="icon-btn back" data-leaf="-1" aria-label="Previous page">' + icon('arrow') + '</button>' +
      '<span role="status"></span><button type="button" class="icon-btn" data-leaf="1" aria-label="Next page">' + icon('arrow') + '</button></div>';
  }
  function leafChanged(part, total) {
    var bar = $('.leaves');
    if (!bar) return;
    bar.hidden = total < 2;
    bar.querySelector('span').textContent = 'Page ' + (part + 1) + ' of ' + total;
    bar.querySelector('.back').disabled = part === 0;
    bar.querySelector('[data-leaf="1"]').disabled = part === total - 1;
  }
  function all(selector) { return Array.from(main.querySelectorAll(selector)); }

  function renderHome() {
    show('home',
      '<div class="hero"><div>' +
      '<h1>' + esc(config.tagline).replace('your ad numbers.', '<span class="marker">$&</span>') + '</h1>' +
      '<p class="lede">Short quizzes on CTR, CPM, CPA and the rest. No more nodding along.</p>' +
      '<a class="btn-primary big" href="#' + (api.session.id ? 'levels' : 'login') + '">Start Learning ' + icon('arrow') + '</a>' +
      '</div><div class="hero-art">' + LW.mascot('default') + '</div></div>');
  }

  function renderAbout() {
    show('about',
      '<div class="split"><div><h1>About ' + esc(config.brand) + '</h1>' +
      '<p class="lede">' + esc(config.brand) + ' teaches you what ad numbers mean, then makes you use them. ' + esc(config.mascot) + ' keeps you company.</p>' +
      '<section><h2>Who it is for</h2><p>Students and anyone starting out in digital marketing. No experience needed.</p></section>' +
      '<section><h2>What the colours mean</h2><p class="hues"><span class="hue healthy">Green: healthy</span> <span class="hue watch">Amber: watch</span> <span class="hue fix">Red: fix</span></p></section>' +
      '<section><h2>How it works</h2><ul class="ticks">' +
      '<li>Answer each question before the timer runs out.</li>' +
      '<li>A right answer earns ' + config.basePoints + ' XP. Each one in a row adds ' + config.comboStep + ' more.</li>' +
      '<li>After every question you see why the answer is right.</li>' +
      '<li>Score ' + config.unlockPercent + '% to open the next level.</li>' +
      '<li>You can retake a level for ' + config.attemptMultipliers[1] * 100 + '% of the XP, then ' + config.attemptMultipliers[2] * 100 + '% after that.</li>' +
      '<li>Finish a level each day to grow your daily streak.</li></ul></section>' +
      '<p><a class="replay" href="#story">' + esc(LW.story.replay) + '</a></p>' + leafButtons() + '</div>' +
      '<div class="side-mascot">' + LW.mascot('default') + '</div></div>');
    LW.fit({ items: all('.split .lede, .split section'), changed: leafChanged });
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
      '</form><div class="side-mascot">' + LW.mascot('default') + '</div></div>');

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
        location.hash = await storyDue(signup) ? '#story' : '#levels';
      } catch (e) {
        error.textContent = e.message;
        button.disabled = false;
      }
    };
  }

  // ---------- Chemi's story ----------

  var story = { page: 0, back: false, from: 'levels', readyAt: 0 };

  // New learners see it before the Levels page. Remembered on this device; anyone who has already played skips it.
  async function storyDue(signup) {
    if (api.read('learnwise_story_' + api.session.id, null)) return false;
    if (signup) return true;
    await sync().catch(function () { /* go by what this device knows */ });
    return !Object.keys(progress().levels).length;
  }

  function renderStoryTop() {
    top.className = 'story-top';
    top.innerHTML = '<div class="story-dots" role="img" aria-label="Page ' + (story.page + 1) + ' of ' + LW.story.pages.length + '">' +
      LW.story.pages.map(function (p, i) { return '<i' + (i <= story.page ? ' class="on"' : '') + '></i>'; }).join('') + '</div>' +
      '<button type="button" class="btn-outline" data-story-skip>' + esc(LW.story.skip) + '</button>';
  }

  // A panel border drawn twice by a slightly shaky hand. `n` picks the wobble, so it never changes between redraws.
  function panelEdge(n) {
    function off(i, size) { return Math.sin((n * 7 + i) * 12.9898) * size; }
    function line(k, size) {
      var at = [[1, 1], [34, 1], [67, 1], [99, 1], [99, 34], [99, 67], [99, 99], [66, 99], [33, 99], [1, 99], [1, 66], [1, 33]].map(function (p, i) {
        return [(p[0] + off(i + k, size * 0.6)).toFixed(2), (p[1] + off(i + k + 40, size)).toFixed(2)];
      });
      var d = 'M' + at[0];
      for (var i = 1; i <= at.length; i++) d += 'L' + at[i % at.length];
      return d + 'L' + (Number(at[0][0]) + 4) + ' ' + at[0][1];
    }
    return '<svg class="panel-edge" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="' + line(0, 0.7) + '"/><path d="' + line(20, 1) + '"/></svg>';
  }

  function panel(p, n) {
    return '<figure class="panel">' + panelEdge(n) +
      '<figcaption class="' + (p.voice === 'speech' ? 'speech' : 'caption') + '" style="--tail:' + (p.tail || 50) + '%">' + esc(p.text) + '</figcaption>' +
      '<div class="art"><img src="' + esc(p.image) + '" alt="' + esc(p.alt) + '" draggable="false"></div></figure>';
  }

  function renderStory() {
    var words = LW.story, page = words.pages[story.page], last = story.page === words.pages.length - 1;
    if (api.session.id) api.write('learnwise_story_' + api.session.id, 'seen');
    var turnMs = show('story',
      '<h1 class="sr-only">' + esc(words.title) + ', page ' + (story.page + 1) + ' of ' + words.pages.length + '</h1>' +
      '<div class="comic">' + panel(page.top, story.page * 2) + panel(page.bottom, story.page * 2 + 1) + '</div>' +
      '<button type="button" class="btn-primary" data-story-next>' + esc(last ? words.start : words.next) + ' ' + icon('arrow') + '</button>');
    story.readyAt = performance.now() + turnMs; // one swipe or double tap must not turn two pages
    var after = words.pages[story.page + 1];
    if (after) [after.top, after.bottom].forEach(function (p) { new Image().src = p.image; });
  }

  function openStory() {
    story.from = screen === 'about' ? 'about' : 'levels';
    story.page = 0;
    renderStory();
  }

  function turnStory(step) {
    if (performance.now() < story.readyAt) return;
    var to = story.page + step;
    if (to < 0) return;
    if (to === LW.story.pages.length) { location.replace('#levels'); return; } // the browser's back button will not reopen it
    story.page = to;
    story.back = step < 0;
    renderStory();
  }

  function skipStory() {
    if (story.from === 'about') history.back(); else location.replace('#levels');
  }

  // Tap anywhere to go on, or swipe left and right. The last page waits for its button.
  main.addEventListener('click', function (event) {
    if (screen === 'story' && !event.target.closest('button, a') && story.page < LW.story.pages.length - 1) turnStory(1);
  });
  var swipe = null;
  main.addEventListener('pointerdown', function (event) { swipe = screen === 'story' && event.isPrimary ? [event.clientX, event.clientY] : null; });
  main.addEventListener('pointercancel', function () { swipe = null; });
  main.addEventListener('pointerup', function (event) {
    if (!swipe || screen !== 'story') return;
    var dx = event.clientX - swipe[0], dy = event.clientY - swipe[1];
    swipe = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) turnStory(dx < 0 ? 1 : -1);
  });
  document.addEventListener('keydown', function (event) {
    if (screen !== 'story') return;
    if (event.key === 'ArrowRight') turnStory(1);
    if (event.key === 'ArrowLeft') turnStory(-1);
  });

  // Where each circle sits on the Levels page, and the size of the drawing: phones first, then laptops.
  var MAPS = {
    phone: { size: [320, 392], at: [[72, 82], [238, 138], [84, 212], [236, 276], [88, 342]],
      doodles: [['star', 176, 34], ['spark', 296, 214], ['swirl', 24, 282], ['star', 176, 372]] },
    laptop: { size: [1000, 350], at: [[90, 236], [296, 150], [506, 252], [716, 160], [908, 262]],
      doodles: [['star', 196, 74], ['swirl', 398, 316], ['spark', 610, 80], ['star', 812, 318]] }
  };
  var DOODLES = {
    star: '<path d="M0 -11L3 -3L11 -3L5 2L7 10L0 5L-7 10L-5 2L-11 -3L-3 -3Z"/>',
    spark: '<path d="M0 -12V-5M0 5V12M-12 0H-5M5 0H12M-8 -8L-5 -5M8 8L5 5"/>',
    swirl: '<path d="M0 0C4 -4 8 2 3 6C-4 11 -12 3 -8 -5C-3 -14 12 -13 14 -1"/>'
  };
  // The pen line between two circles: it swings out sideways, then drifts into the next one.
  function penLine(a, b, wobble) {
    var dx = b[0] - a[0], dy = b[1] - a[1];
    return 'M' + a[0] + ' ' + a[1] + 'C' + [a[0] + dx * 0.62, a[1] - 14 + wobble, b[0] - dx * 0.66, b[1] + 16 - wobble + dy * 0.05, b[0], b[1]].map(Math.round).join(' ');
  }
  function mapDrawing(kind, doneCount) {
    var map = MAPS[kind], lines = '';
    for (var i = 0; i + 1 < map.at.length; i++) {
      var a = map.at[i], b = map.at[i + 1];
      if (i < doneCount) lines += '<path class="walked" d="' + penLine(a, b, 0) + '"/>';
      lines += '<path d="' + penLine(a, b, 0) + '"/><path class="again-line" d="' + penLine([a[0] + 2, a[1] + 2], [b[0] - 1, b[1] + 3], 5) + '"/>';
    }
    return '<svg class="map map-' + kind + '" viewBox="0 0 ' + map.size.join(' ') + '" aria-hidden="true">' + lines +
      '<g class="doodles">' + map.doodles.map(function (d) { return '<g transform="translate(' + d[1] + ' ' + d[2] + ')">' + DOODLES[d[0]] + '</g>'; }).join('') + '</g></svg>';
  }
  var RING = '<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><path class="fill" d="M52 5C80 4 96 25 95 51C94 79 76 96 49 95C21 94 4 77 5 49C6 23 24 6 52 5Z"/>' +
    '<path class="pen" d="M40 8C68 0 95 20 95 50C96 78 74 97 47 95C20 93 3 74 5 47C7 22 28 5 58 5"/></svg>';

  var openCard = null; // the circle whose card is showing

  function levelCard(p, key) {
    var level = content.byKey(key), info = p.levels[key], tries = attemptsOf(p, key);
    var html;
    if (!level) {
      html = '<h2 id="card-title">Level 4</h2><p>Coming soon.</p>';
    } else {
      html = '<h2 id="card-title">' + esc(level.name) + ': ' + esc(level.title) + '</h2>' +
        '<p>' + level.questions.length + ' questions, ' + config.timers[key] + ' seconds each.</p>' +
        (isOpen(p, key)
          ? '<p class="best">' + (tries ? 'Best score ' + info.best + '% · ' + num(info.points) + ' XP' : info ? 'Passed before' : 'No score yet') + '</p>' +
            '<button type="button" class="' + (info && info.passed ? 'btn-outline' : 'btn-primary') + '" data-play="' + key + '" aria-label="' +
            (tries ? 'Retake ' : 'Start ') + esc(level.name) + '">' + (tries ? 'Retake' : 'Start') + '</button>'
          : '<p class="locked">' + icon('lock') + 'Score ' + config.unlockPercent + '% in ' + esc(content.levels[ORDER.indexOf(key) - 1].name) + ' to open</p>');
    }
    return html + '<button type="button" class="icon-btn card-close" data-close-card aria-label="Close">' + icon('close') + '</button>';
  }

  function showCard(key, focus) {
    var old = $('.level-card'), was = openCard;
    if (old) old.remove();
    main.querySelectorAll('.node').forEach(function (n) { n.setAttribute('aria-expanded', n.dataset.node === key); });
    openCard = key;
    if (!key) { if (focus && was) $('[data-node="' + was + '"]').focus(); return; }
    var node = $('[data-node="' + key + '"]'), card = document.createElement('div');
    card.className = 'level-card card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-labelledby', 'card-title');
    card.innerHTML = levelCard(progress(), key);
    $('.trail').append(card);
    placeCard();
    if (focus) (card.querySelector('[data-play]') || card.querySelector('[data-close-card]')).focus({ preventScroll: true });
  }
  function placeCard() {
    var trail = $('.trail'), card = $('.level-card'), node = $('[data-node="' + openCard + '"]');
    // Browsers disagree on whether positions include the page's zoom, so measure it.
    var zoom = trail.getBoundingClientRect().width / trail.offsetWidth;
    function box(el) {
      var r = el.getBoundingClientRect();
      return { left: r.left / zoom, top: r.top / zoom, bottom: r.bottom / zoom, width: r.width / zoom };
    }
    // Under the circle if there is room, otherwise above it, and never past the sides.
    var area = box(trail), spot = box(node), paper = box(trail.closest('.page'));
    var x = spot.left - area.left + spot.width / 2, below = spot.bottom - area.top + 30; // clear of the name
    var left = Math.max(0, Math.min(trail.clientWidth - card.offsetWidth, x - card.offsetWidth / 2));
    var lowest = paper.bottom - area.top - card.offsetHeight - 10, highest = paper.top - area.top + 8;
    var under = below <= lowest;
    card.classList.toggle('above', !under);
    card.style.left = left + 'px';
    card.style.top = (under ? below : Math.max(highest, spot.top - area.top - card.offsetHeight - 12)) + 'px';
    card.style.setProperty('--point', x - left + 'px');
  }

  function renderLevels() {
    if (!api.session.id) { location.replace('#login'); return; }
    draw('');
    sync().then(function () { if (screen === 'levels' && !run) draw(''); }).catch(function (e) {
      if (e.code === 'login_needed') { api.logout(); player = null; location.hash = '#login'; return; }
      if (screen !== 'levels' || run) return;
      draw(e.code === 'setup_needed' ? 'XP and streaks are not switched on yet. You can still play, and results are kept on this device.' : e.message);
    });

    function draw(message) {
      var p = progress();
      var passed = function (key) { return Boolean(p.levels[key] && p.levels[key].passed); };
      // The learner is on the first open level not passed yet, or on the last one once everything is passed.
      var current = ORDER.filter(function (key) { return isOpen(p, key) && !passed(key); })[0] || ORDER[ORDER.length - 1];
      var walked = 0;
      while (walked < ORDER.length && passed(ORDER[walked])) walked += 1;
      var nodes = ORDER.concat('4').map(function (key, i) {
        var level = content.byKey(key), open = level && isOpen(p, key);
        var name = level ? level.name : 'Level 4', here = key === current;
        var state = level && passed(key) ? 'done' : open ? 'open' : 'locked';
        var small = MAPS.phone, big = MAPS.laptop;
        return '<li class="spot ' + state + (here ? ' current' : '') + '" style="--x:' + small.at[i][0] / small.size[0] + ';--y:' + small.at[i][1] / small.size[1] +
          ';--bx:' + big.at[i][0] / big.size[0] + ';--by:' + big.at[i][1] / big.size[1] + '">' +
          (here ? '<div class="stander">' + LW.mascot('default') + '</div>' : '') +
          '<button type="button" class="node" data-node="' + key + '" aria-haspopup="dialog" aria-expanded="false" aria-label="' + esc(name) + ', ' +
          { done: 'passed', open: here ? 'your current level' : 'open', locked: level ? 'locked' : 'coming soon' }[state] + '">' + RING +
          '<span>' + (state === 'done' ? icon('check') : state === 'locked' ? icon('lock') : level.level) + '</span></button>' +
          '<span class="spot-name" aria-hidden="true">' + esc(name) + '</span></li>';
      }).join('');
      var reopen = shownPage === 'levels' ? openCard : null;
      show('levels',
        '<div class="levels-head"><h1>Hi, ' + esc(api.session.name || 'there') + '!</h1><div class="chips">' +
        '<span class="chip">' + icon('flame') + '<b>' + p.daily_streak + '</b> day streak</span>' +
        '<span class="chip">' + icon('star') + '<b>' + num(p.total_points) + '</b> XP</span></div></div>' +
        (message ? '<p class="notice" role="status">' + esc(message) + '</p>' : '') +
        '<div class="trail">' + mapDrawing('phone', walked) + mapDrawing('laptop', walked) + '<ol>' + nodes + '</ol></div>');
      showCard(reopen);
      LW.fit({
        probe: function () { // the card floats over the page, so it does not count
          var card = $('.level-card');
          if (card) card.hidden = true;
          return function () { if (card) card.hidden = false; };
        },
        after: function () { if (openCard) placeCard(); }
      });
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
        ? '<p class="my-rank"><span class="rank">#' + data.me.rank + '</span><span>You, ' + esc(data.me.name) + '</span><b>' + num(data.me.points) + ' XP</b></p>'
        : '<p class="notice">Your own rank shows here when you <a href="#login">log in</a>.</p>') +
        (data.rows.length
          ? '<ol class="board">' + data.rows.map(function (r) {
            return '<li class="' + (r.is_me ? 'me' : '') + '"><span class="rank">' + r.rank + '</span><span class="who">' + esc(r.name) + (r.is_me ? ' (you)' : '') + '</span><b>' + num(r.points) + '</b></li>';
          }).join('') + '</ol>' + leafButtons()
          : '<div class="empty">' + LW.mascot('default') + '<p>No XP here yet. Finish a level to be the first.</p></div>');
    } catch (e) {
      if (e.code === 'login_needed') { api.logout(); player = null; renderNav(); if (screen === 'leaderboard') loadBoard(); return; }
      html = '<div class="empty">' + LW.mascot('nervous') + '<p>' +
        esc(e.code === 'setup_needed' ? 'The leaderboard is not switched on yet.' : e.message) + '</p></div>';
    }
    if (screen !== 'leaderboard' || board.tab !== tab) return;
    $('#board').innerHTML = html;
    LW.fit({ items: all('.board li'), changed: leafChanged });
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
      index: 0, phase: 'question', answers: {}, combo: 0, misses: 0, points: 0
    };
    result = null;
    LW.loadMascots();
    if (soundOn) ['good', 'great', 'perfect'].forEach(loadClip);
    if (location.hash === '#play') askQuestion(); else location.hash = '#play';
  }

  function question() { return run.level.questions[run.index]; }

  function optionList(item, name) {
    return ['A', 'B', 'C', 'D'].map(function (key) {
      return '<label class="option" data-key="' + key + '"><input type="radio" name="' + name + '" value="' + key + '"><span class="letter">' + key + '</span><span>' + esc(item.options[key]) + '</span></label>';
    }).join('');
  }

  // The tick or cross on an option once it is answered.
  function mark(right) {
    return '<span class="mark">' + icon(right ? 'check' : 'close') + '<span class="sr-only">' + (right ? 'Right answer' : 'Your answer') + '</span></span>';
  }

  // The mascot with a message beside him. On laptops he stands in the margin instead, so only the message shows.
  function reply(face, message, idle) {
    return '<div class="reply' + (idle ? ' idle' : '') + '"><div class="reply-face">' + face + '</div><div>' + message + '</div></div>';
  }

  function askQuestion() {
    run.phase = 'question';
    var q = question();
    var share = rules.attemptMultiplier(run.attemptNo);
    var face = LW.mascot(run.index ? 'thinking' : 'default'); // he settles in before he starts thinking
    var worth = '<p class="worth">Worth ' + Math.round(rules.questionPoints(run.combo) * share) + ' XP' + (share < 1 ? ' (retake)' : '') + '</p>';
    var turnMs = show('question',
      '<div class="question-layout"><form class="question" novalidate><fieldset><legend><h1>' + esc(q.question) + '</h1></legend>' +
      '<div class="options">' + optionList(q, 'answer') + '</div></fieldset>' +
      '<div id="feedback" role="status">' + reply(face, worth, true) + '</div>' +
      '<button class="btn-primary" type="submit" disabled>Submit</button></form>' +
      '<div class="side-mascot"><div id="face">' + face + '</div>' + worth + '</div></div>');

    var form = $('form');
    form.onchange = function () { form.querySelector('[type=submit]').disabled = false; };
    form.onsubmit = function (event) {
      event.preventDefault();
      if (run.phase !== 'question') { explain(); return; }
      var picked = form.querySelector('input:checked');
      if (picked) answer(picked.value);
    };
    keepRoom(reply(face, '<p class="streak-banner">' + icon('flame') + '9 in a row!</p><p class="feedback">' + content.lines.wrongAgain + '</p>'));
    startTimer(config.timers[run.level.key], turnMs);
  }

  // Fits the page as if the feedback were already there, so nothing changes size when it arrives.
  function keepRoom(tallest) {
    LW.fit({ probe: function () {
      var box = $('#feedback'), before = Array.from(box.childNodes);
      box.innerHTML = tallest;
      return function () { box.replaceChildren.apply(box, before); };
    } });
  }

  // Changes his pose without replaying his entrance.
  function pose(name) {
    main.querySelectorAll('#face .mascot, .reply-face .mascot').forEach(function (img) {
      if (img.getAttribute('src') !== LW.mascotSrc(name)) img.src = LW.mascotSrc(name);
    });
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
        el.classList.toggle('low', left <= config.lastSeconds);
        var settling = !run.index && end - Date.now() > (seconds - config.settleSeconds) * 1000;
        pose(left <= config.lastSeconds ? 'nervous' : settling ? 'default' : 'thinking');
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
    var before = livePoints();
    run.answers[q.id] = choice;
    run.phase = 'feedback';
    run.wasRight = ok;
    if (ok) { run.points += rules.questionPoints(run.combo); run.combo += 1; run.misses = 0; } else { run.combo = 0; run.misses += 1; }

    var earned = livePoints() - before, onARoll = run.combo >= config.rowForCelebrating;

    main.querySelectorAll('.option').forEach(function (el) {
      el.querySelector('input').disabled = true;
      if (el.dataset.key === q.correct && ok) el.insertAdjacentHTML('beforeend', '<span class="xp-float">+' + earned + ' XP</span>');
      if (el.dataset.key === choice) el.classList.add(ok ? 'pop' : 'shake');
      if (el.dataset.key === q.correct) { el.classList.add('right'); el.insertAdjacentHTML('beforeend', mark(true)); }
      else if (el.dataset.key === choice) { el.classList.add('wrong'); el.insertAdjacentHTML('beforeend', mark(false)); }
    });
    var say = content.lines;
    var text = ok
      ? '<b>' + say.right + '</b> +' + earned + ' XP.'
      : (choice === null ? say.timeUp : run.misses >= config.rowForSupport ? say.wrongAgain : say.wrong).replace('{answer}', q.correct);
    var mood = ok ? (onARoll ? 'celebrating' : 'happy') : choice === null ? 'asleep' : run.misses >= config.rowForSupport ? 'supportive' : 'blushing';
    var face = '<div class="' + (ok ? 'cheer' : choice === null ? 'doze' : 'wince') + '">' + LW.mascot(mood) + '</div>';
    $('#feedback').innerHTML = reply(face, (onARoll ? '<p class="streak-banner">' + icon('flame') + run.combo + ' in a row!</p>' : '') +
      '<p class="feedback ' + (ok ? 'good' : 'bad') + '">' + text + '</p>');
    $('#face').innerHTML = face;
    $('.worth').hidden = true;
    var button = $('[type=submit]');
    button.disabled = false;
    button.innerHTML = 'See why ' + icon('arrow');
    button.focus({ preventScroll: true });
    renderHud();
    countUp(document.getElementById('xp'), before, livePoints());
    var bar = top.querySelector('.bar i'), full = bar.style.width;
    bar.style.width = (run.index / run.level.questions.length) * 100 + '%';
    void bar.offsetWidth; // let the browser see the old width, so the bar slides to the new one
    bar.style.width = full;
    LW.checkFit();
    play(ok ? 'ding' : 'thud');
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

  // Each reading with its colour, its word and the range it falls in, so colour is never the only clue.
  function healthCheck(readings) {
    var WORDS = { healthy: 'Healthy', watch: 'Watch', fix: 'Fix' };
    return '<section class="health" aria-label="Is that good?">' + Object.keys(readings).map(function (metric) {
      var h = rules.health(metric, readings[metric]);
      return '<div class="reading"><b>' + metric + ' ' + readings[metric] + config.health[metric].unit + '</b><ul>' + Object.keys(h.ranges).map(function (state) {
        return '<li class="hue ' + state + (state === h.state ? ' on" aria-current="true' : '') + '"><b>' + WORDS[state] + '</b> ' + h.ranges[state] + '</li>';
      }).join('') + '</ul></div>';
    }).join('') + '<p>A rule of thumb. It shifts by industry.</p></section>';
  }

  function explain() {
    run.phase = 'explain';
    var q = question(), e = q.explain;
    var next = !run.wasRight ? 'Quick check' : nextLabel();
    show('explain',
      '<div class="explain-head"><div><p class="kicker">Why the answer is ' + q.correct + '</p><h1>' + esc(e.title) + '</h1>' +
      (e.lead ? '<p class="lede">' + esc(e.lead) + '</p>' : '') + '</div>' + LW.mascot('explaining') + '</div>' +
      '<div class="explain-body' + (e.visual.type === 'gems' ? ' wide' : '') + '"><div class="visual" data-wrap>' + visual(e.visual) + '</div><div data-wrap>' +
      (e.formula ? '<div class="working"><h2>Formula</h2>' + e.formula.map(function (f) { return '<p><b>' + esc(f) + '</b></p>'; }).join('') +
        '<h2>Working</h2>' + e.working.map(function (w) { return '<p>' + esc(w) + '</p>'; }).join('') + '</div>' : '') +
      (e.health ? healthCheck(e.health) : '') +
      '<div class="tip"><span class="tip-face">' + LW.mascot('head') + '</span><p>' + esc(e.tip) + '</p></div></div></div>' +
      '<div class="turner"><button type="button" class="btn-outline back" data-leaf="-1" aria-label="Previous page" hidden>' + icon('arrow') + '</button>' +
      '<button type="button" class="btn-primary" data-leaf="1" hidden>More <small></small> ' + icon('arrow') + '</button>' +
      '<button type="button" class="btn-primary" data-next>' + next + ' ' + icon('arrow') + '</button></div>');
    $('[data-next]').onclick = function () { if (run.wasRight) next_(); else quickCheck(); };
    LW.fit({
      items: all(e.visual.type === 'gems' ? '.explain-head .lede, .gem-steps li, .tip' : '.explain-head .lede, .visual > *, .working, .health, .tip'),
      changed: function (part, total) {
        $('.turner .back').hidden = part === 0;
        $('.turner [data-leaf="1"]').hidden = part === total - 1;
        $('.turner [data-next]').hidden = part < total - 1;
        $('.turner small').textContent = (part + 1) + ' of ' + total;
      }
    });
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
    var item = question().quick, note = '<p class="worth">Just for practice, no XP</p>';
    show('quick',
      '<div class="question-layout"><form class="question" novalidate><p class="kicker">Quick check</p>' +
      '<fieldset><legend><h1>' + esc(item.question) + '</h1></legend><div class="options">' + optionList(item, 'quick') + '</div></fieldset>' +
      '<div id="feedback" role="status">' + reply(LW.mascot('head'), note, true) + '</div><button class="btn-primary" type="submit" disabled>Check</button></form>' +
      '<div class="side-mascot"><div id="face">' + LW.mascot('head') + '</div>' + note + '</div></div>');
    keepRoom(reply(LW.mascot('head'), '<p class="feedback"><b>Not this time.</b> ' + esc(item.why) + '</p>'));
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
        if (el.dataset.key === item.correct) { el.classList.add('right'); el.insertAdjacentHTML('beforeend', mark(true)); }
        else if (el.dataset.key === picked.value) { el.classList.add('wrong'); el.insertAdjacentHTML('beforeend', mark(false)); }
        if (el.dataset.key === picked.value) el.classList.add(ok ? 'pop' : 'shake');
      });
      var face = '<div class="' + (ok ? 'cheer' : 'wince') + '">' + LW.mascot('head') + '</div>';
      $('#feedback').innerHTML = reply(face, '<p class="feedback ' + (ok ? 'good' : 'bad') + '"><b>' + (ok ? 'You got it!' : 'Not this time.') + '</b> ' + esc(item.why) + '</p>');
      $('#face').innerHTML = face;
      LW.checkFit();
      button.innerHTML = nextLabel() + ' ' + icon('arrow');
      button.focus({ preventScroll: true });
      play(ok ? 'ding' : 'thud');
    };
  }

  // Level 1: put the eight metrics in funnel order. No points.
  function activity() {
    run.phase = 'activity';
    var steps = content.journey, at = 0;
    var pool = steps.map(function (s) { return s[0]; }).sort(function () { return Math.random() - 0.5; });
    show('activity',
      '<p class="kicker">User journey · just for practice, no XP</p><h1>Put the 8 metrics in order</h1>' +
      '<div class="journey"><div><div class="clue card" role="status"></div><div class="pool">' + pool.map(function (m) {
        return '<button type="button" class="btn-outline" data-metric="' + esc(m) + '">' + esc(m) + '</button>';
      }).join('') + '</div></div><ol class="slots">' + steps.map(function () { return '<li><span></span></li>'; }).join('') + '</ol></div>' +
      '<button type="button" class="btn-primary" data-next hidden>Next question ' + icon('arrow') + '</button>');

    var clue = $('.clue'), slots = main.querySelectorAll('.slots li');
    function showClue(prefix) {
      slots.forEach(function (li, i) { li.classList.toggle('now', i === at); });
      clue.innerHTML = '<b>Step ' + (at + 1) + ' of ' + steps.length + '</b><p>' + (prefix || '') + esc(steps[at][1]) + '</p>';
      LW.checkFit();
    }
    $('.pool').onclick = function (event) {
      var button = event.target.closest('[data-metric]');
      if (!button) return;
      if (button.dataset.metric !== steps[at][0]) {
        button.classList.remove('shake');
        void button.offsetWidth; // restart the shake
        button.classList.add('shake');
        showClue('<strong>Not ' + esc(button.dataset.metric) + '.</strong> ');
        play('thud');
        return;
      }
      slots[at].classList.add('filled');
      slots[at].firstChild.textContent = steps[at][0];
      button.remove();
      at += 1;
      play('ding');
      if (at < steps.length) { showClue(); return; }
      slots.forEach(function (li) { li.classList.remove('now'); });
      clue.innerHTML = '<div class="clue-done">' + LW.mascot('happy') + '<p><b>That is the full journey!</b> Compare each step with the next to see where people drop off.</p></div>';
      var next = $('[data-next]');
      next.hidden = false;
      LW.checkFit();
      next.focus({ preventScroll: true });
      next.onclick = advance;
    };
    showClue();
  }

  // ---------- Results ----------

  function finish() {
    var finished = run, key = finished.level.key;
    clearInterval(finished.timer);
    var attemptKey = api.queueResult(key, finished.answers);
    result = {
      level: finished.level,
      attemptNo: finished.attemptNo,
      grade: rules.gradeLevel(finished.level, finished.answers, finished.attemptNo),
      status: 'Saving…'
    };
    var mine = result;
    mine.bonus = rules.chestBonus(mine.grade, attemptKey);
    mine.streak = streakNow();
    run = null;
    location.hash = '#results';
    var entrance = new Promise(function (done) { setTimeout(done, 1200); }); // let it finish before any redraw

    sync().then(function (saved) {
      var reply = saved[attemptKey];
      if (reply) { mine.attemptNo = reply.attempt_no; mine.grade.points = reply.points - mine.bonus; }
      mine.streak = player.daily_streak;
      mine.status = '';
    }).catch(function (e) { mine.status = saveMessage(e); })
      .then(function () { return entrance; })
      .then(function () { if (screen === 'results' && result === mine) renderResults(); });
  }

  // The streak including the level just finished, before the server has confirmed it.
  function streakNow() {
    if (!player) return 1;
    return player.played_today ? player.daily_streak : player.daily_streak + 1;
  }

  function topicList(title, className, topics, empty) {
    return '<section class="card ' + className + '"><h2>' + title + '</h2>' +
      (topics.length ? '<ul>' + topics.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '<p>' + empty + '</p>') + '</section>';
  }

  function renderResults() {
    if (!result) { location.replace('#levels'); return; }
    var g = result.grade, p = progress();
    var next = content.levels[ORDER.indexOf(result.level.key) + 1];
    var xp = g.points + (result.chestOpen ? result.bonus : 0);
    var first = !result.seen;
    result.seen = true;
    var turnMs = show('results',
      '<div class="results-head">' + soundButton() + (lessMotion() ? confetti() : '') + LW.mascot(g.passed ? 'trophy' : 'determined') + '<div><p class="kicker">' + esc(result.level.name) + ' · attempt&nbsp;' + result.attemptNo + '</p>' +
      '<h1>' + (g.percentage === 100 ? 'Perfect score!' : g.passed ? 'You passed!' : 'Almost there') + '</h1>' +
      '<p>' + g.correct + ' of ' + g.total + ' right. ' + (g.passed ? '' : (next ? esc(next.name) + ' opens' : 'You pass') + ' at ' + config.unlockPercent + '%. ') +
      content.lines.results[g.percentage === 100 ? 'perfect' : g.passed ? 'passed' : 'notYet'] + '</p></div></div>' +
      '<dl class="stats"><div class="ring" style="--score:' + g.percentage + '%"><dt>Score</dt><dd><span id="score">' + g.percentage + '</span>%</dd></div>' +
      '<div><dt>XP earned</dt><dd id="earned">' + num(xp) + '</dd></div>' +
      '<div><dt>Streak</dt><dd>' + plural(result.streak, 'day') + '</dd></div><div><dt>Best combo</dt><dd>' + g.best_combo + '</dd></div></dl>' +
      (result.bonus ? '<div id="chest">' + chest() + '</div>' : '') +
      (g.multiplier < 1 ? '<p class="muted">Retakes earn ' + g.multiplier * 100 + '% of the XP.</p>' : '') +
      (result.status ? '<p class="notice" role="status">' + esc(result.status) + '</p>' : '') +
      '<div class="topics" data-wrap>' + topicList('Mastered', 'mastered', g.mastered, 'Nothing here yet. Your next try can change that.') +
      topicList('To work on', 'work-on', g.to_work_on, 'Nothing. You got everything right!') + '</div>' + leafButtons() +
      '<div class="row">' +
      (next && (g.passed || isOpen(p, next.key)) ? '<button type="button" class="btn-primary" data-forward data-play="' + next.key + '">Next: ' + esc(next.name) + ' ' + icon('arrow') + '</button>' : '') +
      '<button type="button" class="' + (g.passed ? 'btn-outline' : 'btn-primary') + '" data-play="' + result.level.key + '">Retake</button>' +
      '<a class="btn-outline" href="#levels">All levels</a></div>');
    LW.fit({
      items: all('.results-head, .stats, #chest, .screen-results > .muted, .screen-results > .notice, .topics > section'), part: result.part,
      changed: function (part, total) { result.part = part; leafChanged(part, total); }
    });
    if (!first) return;
    if (turnMs) $('#earned').textContent = $('#score').textContent = '0';
    setTimeout(function () {
      if (screen !== 'results') return;
      celebrate(resultSound(g.percentage)); // every finished level is celebrated, whatever the score
      confettiFall();
      if (turnMs) { countUp($('#earned'), 0, xp); countUp($('#score'), 0, g.percentage); }
    }, turnMs);
  }

  // The surprise chest. Its XP is already saved with the level, so opening it is only for fun.
  function chest() {
    var open = result.chestOpen;
    var art = '<svg viewBox="0 0 96 84" aria-hidden="true"><g stroke="#0E1B3D" stroke-width="4" stroke-linejoin="round">' +
      (open
        ? '<path d="M14 40L8 18Q48 0 88 18L82 40Z" fill="#8A4B1F"/><path d="M18 42Q48 22 78 42Z" fill="#FFE23D"/><circle cx="36" cy="36" r="6" fill="#FFC81F" stroke-width="2.5"/><circle cx="52" cy="32" r="6" fill="#FFC81F" stroke-width="2.5"/><circle cx="64" cy="37" r="6" fill="#FFC81F" stroke-width="2.5"/>'
        : '<path d="M12 42V32Q12 12 34 12H62Q84 12 84 32V42Z" fill="#C97B34"/>') +
      '<rect x="12" y="42" width="72" height="36" rx="5" fill="#C97B34"/><path d="M28 42V78M68 42V78" fill="none"/><rect x="41" y="36" width="14" height="18" rx="3" fill="#FFC81F"/></g></svg>';
    return open
      ? '<p class="chest open" role="status">' + art + '<b>+' + result.bonus + ' XP bonus!</b></p>'
      : '<button type="button" class="chest" data-chest>' + art + '<span><b>Surprise chest!</b>Tap to open it</span></button>';
  }
  function openChest() {
    result.chestOpen = true;
    $('#chest').innerHTML = chest();
    LW.checkFit();
    countUp($('#earned'), result.grade.points, result.grade.points + result.bonus);
    play('chest');
  }

  // ---------- Moving between screens ----------

  // The page corner does the same as this page's forward button. It never picks or submits an answer.
  LW.nextPage = function () {
    if (turnLeaf(1)) return true;
    var button = null;
    if (screen === 'home') button = $('.btn-primary');
    else if (screen === 'story') button = $('[data-story-next]');
    else if (screen === 'results') button = $('[data-forward]');
    else if (screen === 'explain' || screen === 'activity') button = $('[data-next]:not([hidden])');
    else if ((screen === 'question' || screen === 'quick') && $('.option input:disabled')) button = $('[type=submit]');
    if (button) button.click();
    return Boolean(button);
  };

  var SCREENS = {
    home: renderHome, about: renderAbout, story: openStory, levels: renderLevels,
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
      here += 1;
      history.pushState({ page: here }, '', '#play');
      askToLeave('#' + name);
      return;
    }
    if (name === 'play') { location.replace('#levels'); return; }
    (SCREENS[name] || renderHome)();
  }

  document.addEventListener('click', function (event) {
    var el = event.target.closest('button');
    if (screen === 'levels' && openCard && !event.target.closest('.level-card, .node')) showCard(null);
    if (!el) return;
    if ('storyNext' in el.dataset) turnStory(1);
    else if ('storySkip' in el.dataset) skipStory();
    else if (el.dataset.leaf) turnLeaf(Number(el.dataset.leaf));
    else if (el.dataset.play) startLevel(el.dataset.play);
    else if (el.dataset.tab) pickTab(el.dataset.tab);
    else if ('askLeave' in el.dataset) askToLeave('#levels');
    else if (el.dataset.node) showCard(el.dataset.node === openCard ? null : el.dataset.node, true);
    else if ('closeCard' in el.dataset) showCard(null, true);
    else if ('chest' in el.dataset) openChest();
    else if ('stay' in el.dataset) dialog.close();
    else if ('leave' in el.dataset) {
      dialog.close();
      if (run) clearInterval(run.timer);
      run = null;
      location.hash = leavingTo;
    } else if ('sound' in el.dataset) {
      soundOn = !soundOn;
      if (!soundOn) hush();
      api.write('learnwise_audio', soundOn ? 'on' : 'off');
      el.setAttribute('aria-pressed', soundOn);
      el.innerHTML = icon(soundOn ? 'sound' : 'mute');
    } else if ('logout' in el.dataset) {
      api.logout();
      player = result = null;
      if (screen === 'home') renderHome(); else location.hash = '#home';
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && screen === 'levels' && openCard) showCard(null, true);
  });

  // Arrow keys move between leaderboard tabs.
  document.addEventListener('keydown', function (event) {
    if (!event.target.dataset || !event.target.dataset.tab) return;
    var step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    var i = TABS.findIndex(function (t) { return t[0] === board.tab; });
    pickTab(TABS[(i + step + TABS.length) % TABS.length][0], true);
  });

  window.addEventListener('hashchange', function () { trackHistory(); route(); });
  window.addEventListener('beforeunload', function (event) { if (run) event.preventDefault(); });
  window.addEventListener('online', function () { if (api.session.id) sync().catch(function () { /* try again later */ }); });

  if (api.session.id) loadCachedPlayer();
  trackHistory();
  route();
})(window.LW);
