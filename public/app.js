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
  var lockedAt = 0;       // when the answer on this page was locked, 0 before that
  var practice = null;    // the guided walkthrough opened from "To work on"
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
    flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2.5-6.5C10 9 11 7 12 3z"/><path d="M12 20.5a3 3 0 0 1-3-3c0-2 3-4.5 3-4.5s3 2.5 3 4.5a3 3 0 0 1-3 3z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    check: '<path d="M4 13l5 5L20 6"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9zM16 9.5c1.2 1.5 1.2 3.5 0 5M18.7 7c2.7 3 2.7 7 0 10"/>',
    mute: '<path d="M4 9v6h4l5 4V5L8 9z"/><path class="slash" d="M4 3.5l16 17"/>'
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
    click: [[0, 0.045, 1500, 0.05, 'sine', 900]],
    ding: [[0, 0.35, 1175, 0.14, 'sine'], [0.07, 0.45, 1760, 0.12, 'sine'], [0.07, 0.25, 3520, 0.025, 'sine']],
    thud: [[0, 0.2, 190, 0.3, 'triangle', 70]],
    fanfare: [[0, 0.14, 523, 0.12, 'triangle'], [0.11, 0.14, 659, 0.12, 'triangle'], [0.22, 0.14, 784, 0.12, 'triangle'],
      [0.35, 0.6, 1047, 0.13, 'triangle'], [0.35, 0.6, 784, 0.07, 'triangle'], [0.35, 0.6, 659, 0.07, 'triangle']],
    chest: [[0, 0.14, 784, 0.08, 'sine'], [0.07, 0.14, 988, 0.08, 'sine'], [0.14, 0.14, 1319, 0.08, 'sine'], [0.22, 0.6, 1568, 0.08, 'sine']]
  };
  // Vibration in milliseconds: buzz, pause, buzz. Phones that cannot vibrate skip it.
  var BUZZ = { click: 30, wrong: [40, 60, 40], fanfare: [60, 40, 120] };
  function buzz(name) { if (soundOn && BUZZ[name] && navigator.vibrate) navigator.vibrate(BUZZ[name]); }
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
  // A right answer: click, ding and a short buzz. A wrong one: thud and a longer buzz.
  function answerSound(ok) {
    if (ok) play('click'); else buzz('wrong');
    play(ok ? 'ding' : 'thud', true);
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
    return '<button type="button" class="icon-btn" data-sound aria-label="Turn sound ' + (soundOn ? 'off' : 'on') + '">' + icon(soundOn ? 'sound' : 'mute') + '</button>';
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

  var PLAYABLE = content.playable.map(function (l) { return l.key; });

  // Server progress plus anything finished on this device that is still waiting to be saved.
  function progress() {
    var p = JSON.parse(JSON.stringify(player || { daily_streak: 0, total_points: 0, levels: {} }));
    api.pending().forEach(function (item) {
      if (!content.byKey(item.level)) return; // from before Level 3 became one level: counted once the server has it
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
  // Levels without questions are stepped over, so they never block the way.
  function isOpen(p, key) {
    var i = PLAYABLE.indexOf(key);
    return i === 0 || (i > 0 && (Boolean(p.levels[PLAYABLE[i - 1]] && p.levels[PLAYABLE[i - 1]].passed) || Boolean(p.levels[key])));
  }
  function levelAfter(key) { return content.playable[PLAYABLE.indexOf(key) + 1]; }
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

  // ---------- Leo ----------

  // A random line for this moment, never the same one twice running. `facts` turns on lines marked "only".
  var lastLine = {};
  function line(moment, facts) {
    var able = content.lines[moment].filter(function (l) { return !l.only || (facts && facts[l.only]); })
      .map(function (l) { return l.text || l; });
    var fresh = able.filter(function (l) { return l !== lastLine[moment]; });
    var pick = (fresh.length ? fresh : able)[Math.floor(Math.random() * (fresh.length || able.length))];
    lastLine[moment] = pick;
    return pick.replace('{seconds}', facts && facts.seconds);
  }
  function longest(moments) {
    return moments.reduce(function (list, m) { return list.concat(content.lines[m]); }, [])
      .map(function (l) { return l.text || l; }).sort(function (a, b) { return b.length - a.length; })[0];
  }
  // Leo and his speech bubble. `mood` colours the bubble and moves him, `extra` is shown under it. No text, no bubble.
  function leo(pose, text, mood, extra) {
    var act = { good: 'cheer', bad: 'wince', late: 'doze' }[mood] || '';
    return '<div class="leo-face ' + act + '">' + LW.mascot(pose) + '</div><div class="leo-say">' +
      '<p class="bubble says ' + (mood || '') + '"' + (text ? '' : ' hidden') + '>' + esc(text) + '</p>' + (extra || '') + '</div>';
  }
  // Leo in whatever space the page has left: the more room, the bigger he is. See .leo-room in styles.css.
  function leoRoom(inside, attributes) { return '<div class="leo-room"><div class="leo"' + (attributes || '') + '>' + inside + '</div></div>'; }
  // The main button, in the same place on every screen.
  function dock(button) { return '<div class="dock">' + button + '</div>'; }
  // The arrow on question, explanation, tip and practice screens. Its name is read out, not shown.
  function arrowButton(name, attributes) { return '<button class="go" aria-label="' + esc(name) + '" ' + attributes + '>' + icon('arrow') + '</button>'; }
  // *Stars* around a metric name become the highlighter.
  function marked(text) { return esc(text).replace(/\*(.+?)\*/g, '<mark>$1</mark>'); }
  function shuffle(list) {
    var out = list.slice();
    for (var i = out.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = out[i]; out[i] = out[j]; out[j] = t; }
    return out;
  }
  function isNew() { return !api.session.id || !Object.keys(progress().levels).length; }
  function welcome() { return line(isNew() ? 'firstVisit' : 'returning'); }

  // Nothing behind this page is open to a visitor, so the corner stops here.
  function signOut() {
    api.logout();
    player = null;
    entry.back = 0;
    history.replaceState(entry, '');
  }

  // ---------- Header ----------

  function brand() {
    return '<a class="brand" href="#home"><span class="brand-mark">' + LW.mascot('head') + '</span>' +
      '<span class="brand-name">' + esc(config.brand) + '</span></a>';
  }

  function renderNav() {
    top.className = 'nav';
    top.innerHTML = (screen === 'home' ? '<div class="brand-block">' + brand() + '<p class="tagline">' + esc(config.tagline) + '</p></div>' : brand()) + soundButton() +
      (api.session.id
        ? '<button type="button" class="btn-outline" data-logout>' + icon('user') + 'Log out</button>'
        : '<a class="btn-outline" href="#login">' + icon('user') + 'Log in</a>');
  }

  // The divider tabs on the right edge. They tuck in during a level, the story and the screen before it, so nobody taps one by accident.
  function markDividers() {
    var tucked = Boolean(run || practice) || screen === 'story' || screen === 'hello', at = screen === 'levels' || screen === 'intro' ? 'start' : screen;
    dividers.classList.toggle('tucked', tucked);
    dividers.inert = tucked;
    dividers.querySelectorAll('a').forEach(function (tab) {
      if (tab.hash === '#' + at) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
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
      (run.pro ? '' : '<span class="chip">' + icon('star') + '<b id="xp">' + num(livePoints()) + '</b> XP</span>') + '</div>';
  }

  function renderPracticeTop() {
    var total = practice.total;
    top.className = 'hud';
    top.innerHTML = '<button type="button" class="icon-btn" data-end-practice aria-label="Back to the list">' + icon('close') + '</button>' +
      '<div class="hud-progress"><span>' + esc(practice.topic) + '</span><div class="bar" role="img" aria-label="Part ' + (practice.at + 1) + ' of ' + total + '"><i style="width:' + (practice.at + 1) / total * 100 + '%"></i></div></div>' + soundButton();
  }

  // ---------- Screens outside a level ----------

  // Which way a page turns. Screens later in this list come after the earlier ones.
  var PLACE = ['home', 'login', 'hello', 'story', 'start', 'levels', 'intro', 'about', 'leaderboard', 'question', 'results', 'review'];
  var entry = null;         // this page in the browser history: its number, and how many steps back the previous page is (0: there is none)
  var shownHash = '';       // the address of that page
  var swappedTo = '';       // an address that takes the place of the current one
  var historyMove = null;   // 'back' or 'forward' after the browser's own buttons, otherwise null
  function isBack(name) {
    if (run || practice) return false; // playing always goes forward
    if (name === 'story' && screen === 'story') return story.back;
    if (historyMove) return historyMove === 'back';
    if (name === 'story') return false;
    if (name === 'login') return false;
    var from = PLACE.indexOf(screen);
    return PLACE.indexOf(name) < (from < 0 ? PLACE.indexOf('question') : from); // the other quiz pages count as 'question'
  }
  function nameIn(hash) { return hash.slice(1) || 'home'; }
  // Pages the corner steps over on the way back: a quiz that is over, its own results when it is played again,
  // the log-in page, and pages that need a log-in once nobody is logged in.
  function stepsOver(hash, next) {
    var name = nameIn(hash);
    if (['play', 'login', 'signup'].indexOf(name) >= 0) return true;
    if (nameIn(next) === 'play') return name === 'results' || name === 'review';
    return !api.session.id && ['home', 'about', 'leaderboard', 'story'].indexOf(name) < 0;
  }
  function entryAfter(hash) {
    if (!entry) return { page: 1, back: 0 };
    return { page: entry.page + 1, back: stepsOver(shownHash, hash) ? entry.back && entry.back + 1 : 1 };
  }
  // Numbers each history entry, so the browser's back button can be told apart from a link.
  function trackHistory() {
    var known = history.state, hash = location.hash;
    historyMove = null;
    if (known && typeof known.page === 'number') {
      if (entry) historyMove = known.page < entry.page ? 'back' : known.page > entry.page ? 'forward' : null;
      entry = { page: known.page, back: known.back || 0 };
    } else {
      if (!entry || swappedTo !== hash) entry = entryAfter(hash); // a swapped page keeps the number of the one it replaces
      history.replaceState(entry, '');
    }
    swappedTo = '';
    shownHash = hash;
  }
  // Opens a page in place of this one, so the way back never leads here again.
  function swapTo(hash) {
    swappedTo = hash;
    location.replace(hash);
  }

  // Draws a screen. Turns the page if it is a different one, and returns how long the turn takes in ms.
  function show(name, html) {
    var page = name + (run ? run.index : practice ? 'practice' + practice.at : name === 'story' ? story.page : name === 'intro' ? introKey : ''), turnMs = 0;
    if (shownPage && page !== shownPage) {
      turnMs = LW.turnPage(isBack(name));
      paperSound();
      document.getElementById('corner-hint').hidden = true;
    }
    // A redraw of the page already on show must not replay its entrance.
    main.className = 'screen screen-' + name + (page === shownPage ? ' again' : '');
    main.style.setProperty('--wait', turnMs + 'ms'); // entrances start once the page has turned
    shownPage = page;
    screen = name;
    main.innerHTML = html;
    if (run) renderHud(); else if (practice) renderPracticeTop(); else if (name === 'story') renderStoryTop(); else if (name === 'intro') renderIntroTop(); else renderNav();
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

  // Breaks a line from Leo in the middle, so his bubble is always two lines.
  function twoLines(text) {
    var words = text.split(' '), best = '', gap = Infinity;
    words.forEach(function (w, i) {
      var first = words.slice(0, i).join(' '), rest = words.slice(i).join(' ');
      if (i && Math.abs(first.length - rest.length) < gap) { gap = Math.abs(first.length - rest.length); best = first + '\n' + rest; }
    });
    return best || text;
  }

  function renderHome() {
    show('home',
      '<div class="hero"><div>' +
      '<h1>Is this ad working? <span class="marker">Learn to tell.</span></h1>' +
      '<p class="lede">From CTR to ROAS, learn what the numbers are telling you, one short quiz at a time.</p>' +
      // Somebody new to this device needs an account first. The "Log in" button at the top is for everyone else.
      '<a class="btn-primary big" href="#' + (api.session.id ? 'start' : api.knownDevice() ? 'login' : 'signup') + '">Start Learning ' + icon('arrow') + '</a>' +
      '</div><div class="leo leo-stand hero-art">' + leo('default', twoLines(welcome())) +
      '<span class="jot jot-ctr">Is a 2% CTR good?</span><span class="jot jot-ad">Which ad won?</span></div></div>');
  }

  // Learn or Pro challenge, before the map.
  function renderStart() {
    if (!api.session.id) { swapTo('#login'); return; }
    var first = firstChoice();
    show('start',
      '<h1>' + esc(first ? LW.story.firstChoice.title : 'How do you want to play?') + '</h1><div class="modes">' +
      '<a class="card mode learn" href="#levels"><b>Learn ' + icon('arrow') + '</b><span>New to this? Start here.</span></a>' +
      '<button type="button" class="card mode pro" data-pro><b>Pro challenge ' + icon('arrow') + '</b><span>You know more than you think. Let\'s see!</span></button></div>' +
      leoRoom(leo('default', first ? LW.story.firstChoice[first] : welcome())));
    sync().catch(function (e) {
      if (e.code === 'login_needed' && screen === 'start') { signOut(); location.hash = '#login'; }
    });
  }

  function renderAbout() {
    show('about',
      '<div class="split"><div><h1>Pocket guide to ad numbers</h1>' +
      '<p class="lede">' + marked('A *tiny change* in pigment makes a new hue. Ad numbers work the same way.') + '</p>' +
      '<p class="sum-note"><b>CTR 1% → 2% = twice the clicks!</b><small>for the same impressions</small></p>' +
      '<p class="lede">' + marked(config.brand + ' helps you spot small changes and *know what they mean*.') + '</p>' +
      '<p class="lede">For anyone starting out in performance marketing.</p>' +
      '<div class="row"><button type="button" class="btn-outline" data-rules>How to play</button>' +
      '<a class="btn-outline" href="#story">' + esc(LW.story.replay) + '</a></div></div>' +
      '<div class="side-mascot">' + LW.mascot('default') + '</div></div>');
  }

  var rulesDialog = document.getElementById('rules-dialog');
  rulesDialog.querySelector('[data-close-rules]').innerHTML = icon('close');
  rulesDialog.querySelector('ul').innerHTML =
    '<li>One answer per question. Missed it? Find it in "To work on".</li>' +
    '<li>Score ' + config.unlockPercent + '% to open the next level.</li>' +
    '<li>Replay any level as often as you like.</li>' +
    '<li>Earn XP for right answers. Finish a level a day to grow your streak.</li>';
  // A tap outside the note closes it too.
  rulesDialog.addEventListener('click', function (event) { if (event.target === rulesDialog) rulesDialog.close(); });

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

    $('[data-mode]').onclick = function () { swapTo('#' + this.dataset.mode); };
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
        var due = await storyDue(signup);
        if (due) api.write(choiceKey(), 'skipped'); // until the story has been told
        location.hash = due ? '#hello' : '#start';
      } catch (e) {
        error.textContent = e.message;
        button.disabled = false;
      }
    };
  }

  // ---------- Leo's story ----------

  var story = { page: 0, back: false, from: 'start', readyAt: 0 };

  // New learners see it before the Levels page. Remembered on this device; anyone who has already played skips it.
  async function storyDue(signup) {
    if (api.read('learnwise_story_' + api.session.id, null)) return false;
    if (signup) return true;
    await sync().catch(function () { /* go by what this device knows */ });
    return !Object.keys(progress().levels).length;
  }

  // The Learn / Pro choice greets a new learner once. "told" or "skipped" says how the story went, null that there is nothing new.
  function choiceKey() { return 'learnwise_first_choice_' + api.session.id; }
  function firstChoice() {
    var how = api.read(choiceKey(), null);
    api.write(choiceKey(), null);
    return how;
  }

  // Leo says hello before the story starts by itself. "Replay story" goes straight to the story.
  function renderHello() {
    if (!api.session.id) { swapTo('#login'); return; }
    var words = LW.story.hello;
    show('hello',
      '<div class="hello-leo">' + LW.mascot('happy') + '</div><h1>' + esc(words.title) + '</h1><p class="lede">' + esc(words.text) + '</p>' +
      '<button type="button" class="btn-primary" data-story-time>' + esc(words.go) + ' ' + icon('arrow') + '</button>' +
      '<button type="button" class="link" data-story-skip>' + esc(LW.story.skip) + '</button>');
    [LW.story.pages[0].top, LW.story.pages[0].bottom].forEach(function (p) { new Image().src = p.image; });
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
      '<figcaption class="' + (p.voice === 'speech' ? 'speech' + (p.by ? '' : ' says') : 'caption') + '" style="--tail:' + (p.tail || 50) + '%">' + esc(p.text) + '</figcaption>' +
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
    story.from = screen === 'about' || screen === 'hello' ? screen : 'start';
    story.page = 0;
    story.back = false;
    renderStory();
  }

  function turnStory(step) {
    if (performance.now() < story.readyAt) return;
    var to = story.page + step;
    if (to < 0) return;
    if (to === LW.story.pages.length) {
      if (api.read(choiceKey(), null)) api.write(choiceKey(), 'told');
      swapTo('#start');
      return;
    } // the browser's back button will not reopen it
    story.page = to;
    story.back = step < 0;
    renderStory();
  }

  function skipStory() {
    if (screen === 'hello') api.write('learnwise_story_' + api.session.id, 'seen');
    if (screen === 'story' && story.from === 'about') history.back(); else swapTo('#start');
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

  // The map: rocks zigzag across a pencil sea. Phones run downwards; laptops run across, at these [x, y] shares.
  var WIDE = [[.08, .68], [.22, .36], [.36, .68], [.5, .36], [.64, .68], [.78, .36], [.92, .68]];
  // Steady "random" numbers, so the sketch is the same on every visit.
  function jitter(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }

  var ROCKS = [
    'M11 61C6 46 20 29 37 18C53 7 79 3 99 10C121 16 134 29 143 49C150 66 139 77 119 79C91 84 53 84 30 80C18 77 14 71 11 61Z',
    'M7 57C10 40 23 31 37 22C51 10 67 5 87 8C104 10 113 19 127 28C141 38 148 55 142 69C134 83 104 81 74 82C46 82 17 83 10 73C6 68 6 62 7 57Z',
    'M11 50C20 34 31 13 58 9C80 3 101 8 115 19C131 29 145 45 141 63C137 79 117 80 92 81C65 81 40 85 23 77C8 70 5 61 11 50Z'
  ];
  // One rock: ripples on the water, the stone, its shaded underside, a pencil outline and a little moss.
  function rock(n) {
    var d = ROCKS[n % ROCKS.length];
    return '<svg class="rock" viewBox="0 0 150 86" aria-hidden="true">' +
      '<g class="ripples"><path d="M-7 66C-9 80 8 89 30 91"/><path d="M45 94C68 97 96 96 112 93"/><path d="M122 89C141 85 155 76 154 64"/><path d="M14 98C28 101 40 102 52 102"/></g>' +
      '<g' + (n % 2 ? ' transform="matrix(-1 0 0 1 150 0)"' : '') + '><path class="body" d="' + d + '"/>' +
      '<path class="under" d="M13 66C40 75 108 76 141 61C141 74 131 78 119 79C91 84 53 84 30 80C20 78 16 73 13 66Z"/>' +
      '<path class="edge" d="' + d + '"/><path class="edge again-edge" d="' + d + '" transform="translate(1.6 1.2) rotate(-.7 75 45)"/>' +
      '<path class="moss" transform="translate(6 24) scale(.7)" d="M17 68C22 63 27 70 32 68C37 67 38 74 44 74C49 74 50 79 57 81C45 83 32 82 25 79C20 76 18 73 17 68Z"/></g></svg>';
  }

  // Signs standing in the water.
  var SIGNS = {
    ctr: '<svg viewBox="0 0 70 58"><path class="post" d="M32 34L30 55L38 55L38 34Z"/><path class="board-wood" d="M5 8L65 4L67 34L7 38Z"/><text x="36" y="26" transform="rotate(-4 36 21)">CTR ↑</text><path class="wave" d="M17 55C27 58 43 58 53 54"/></svg>',
    // ROAS has fallen in: a life ring with a tag across it.
    roas: '<svg class="bob" viewBox="0 0 70 52"><ellipse class="ring-white" cx="35" cy="23" rx="24" ry="16"/><ellipse class="ring-red" cx="35" cy="23" rx="24" ry="16" pathLength="80" stroke-dasharray="10 10" stroke-dashoffset="5"/>' +
      '<ellipse class="ring-line" cx="35" cy="23" rx="29.5" ry="21.5"/><ellipse class="ring-line" cx="35" cy="23" rx="18.5" ry="10.5"/><rect class="board-wood paper-tag" x="9" y="18" width="52" height="14" rx="4"/><text x="35" y="29">ROAS ↓</text>' +
      '<path class="wave" d="M4 44C9 49 17 50 24 49M46 49C54 50 63 48 67 42"/></svg>',
    // CAC is circling: a fin and its wake, with a wooden tag beside it.
    cac: '<svg viewBox="0 0 96 48"><path class="post" d="M20 30L19 43L25 43L24 30Z"/><path class="board-wood" d="M0 16L46 14L47 31L1 33Z"/><text x="23.5" y="27.5">CAC ↑</text>' +
      '<g transform="translate(8 0)"><g class="drift"><path class="fin" d="M41 40C43 24 53 10 70 4C64 17 65 30 72 40Z"/><path class="wave" d="M38 41C48 44 62 39 74 41M73 36C78 37 81 40 87 40M70 45C75 44 79 47 84 46"/></g></g></svg>'
  };

  // Is there painted water at public/map-water.png? Looked for once; the drawn sea stands in without it.
  var waterArt = null;
  function findWaterArt() {
    if (waterArt !== null) return;
    waterArt = false;
    var img = new Image();
    img.onload = function () {
      waterArt = true;
      var trail = $('.trail');
      if (trail) trail.classList.add('painted');
    };
    img.src = 'map-water.png';
  }

  // The sea, the dashed path and the signs are drawn once the rocks have their places.
  function drawSea() {
    var trail = $('.trail');
    if (!trail) return;
    var w = trail.clientWidth, h = trail.clientHeight;
    var at = Array.from(trail.querySelectorAll('.spot'), function (s) { return { x: s.offsetLeft, y: s.offsetTop }; });
    var wide = at[1].x - at[0].x < w / 3; // laid out across the page
    // A wash of blue with a wandering edge, then some short pencil strokes lying flat on it.
    var edge = [], n = 0, i;
    function point(x, y) { edge.push([x + jitter(n++) * 20 - 10, y + jitter(n++) * 20 - 10]); }
    for (i = 0; i <= 6; i++) point(w * i / 6, 6);
    for (i = 1; i <= 10; i++) point(w + 3, h * i / 10);
    for (i = 5; i >= 0; i--) point(w * i / 6, h - 4);
    for (i = 9; i >= 1; i--) point(-3, h * i / 10);
    // Rounded from middle to middle, so the shore has no corners.
    var mid = edge.map(function (p, i) { var q = edge[(i + 1) % edge.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; });
    var wash = 'M' + mid[mid.length - 1] + edge.map(function (p, i) { return 'Q' + p + ' ' + mid[i]; }).join('') + 'Z';
    var strokes = '';
    for (var y = 22; y < h - 12; y += 17) {
      for (var x = jitter(n++) * 50; x < w - 34; x += 62 + jitter(n++) * 60) {
        strokes += 'M' + x.toFixed(1) + ' ' + (y + jitter(n++) * 9).toFixed(1) + 'q' + (9 + jitter(n++) * 6).toFixed(1) + ' -3 ' + (18 + jitter(n++) * 12).toFixed(1) + ' 0';
      }
    }
    var route = at.slice(1).map(function (b, i) { var a = at[i]; return 'M' + a.x + ' ' + a.y + 'Q' + (a.x + (b.x - a.x) * .8) + ' ' + (a.y + (b.y - a.y) * .2) + ' ' + b.x + ' ' + b.y; }).join('');
    $('.sea').setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    $('.sea').innerHTML = '<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="2" seed="4"/>' +
      '<feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 3 -1.1"/><feComposite in="SourceGraphic" operator="in"/></filter>' +
      '<g class="drawn"><path class="shore" d="' + wash + '"/><path class="wash" d="' + wash + '"/><path class="grain" d="' + wash + '" filter="url(#grain)"/><path class="strokes" d="' + strokes + '"/></g>' +
      '<path class="route" d="' + route + '"/>';
    // CTR near the top left, ROAS halfway down on the right, CAC in the bottom corner: always in open water.
    var spots = wide ? [[at[0].x, at[1].y - 70], [at[4].x, at[1].y - 70], [at[5].x + 8, at[0].y + 34]]
      : [[at[0].x - 10, at[1].y + 4], [at[1].x + 8, at[4].y - 6], [at[1].x, at[6].y + 4]];
    trail.querySelectorAll('.sign').forEach(function (sign, i) {
      sign.style.left = spots[i][0] + 'px';
      sign.style.top = Math.max(32, spots[i][1]) + 'px';
    });
  }

  function renderLevels() {
    if (!api.session.id) { swapTo('#login'); return; }
    draw('');
    sync().then(function () { if (screen === 'levels' && !run) draw(''); }).catch(function (e) {
      if (e.code === 'login_needed') { signOut(); location.hash = '#login'; return; }
      if (screen !== 'levels' || run) return;
      draw(e.code === 'setup_needed' ? 'XP and streaks are not switched on yet. You can still play, and results are kept on this device.' : e.message);
    });

    function draw(message) {
      var p = progress();
      var passed = function (key) { return Boolean(p.levels[key] && p.levels[key].passed); };
      // The learner is on the first open level not passed yet, or on the last one once everything is passed.
      var current = PLAYABLE.filter(function (key) { return isOpen(p, key) && !passed(key); })[0] || PLAYABLE[PLAYABLE.length - 1];
      var nodes = content.levels.map(function (level, i) {
        var key = level.key, soon = !level.questions.length, here = key === current;
        var state = passed(key) ? 'done' : isOpen(p, key) ? 'open' : 'locked';
        return '<li class="spot ' + state + (here ? ' current' : '') + '" style="--t:' + i / (content.levels.length - 1) + ';--bx:' + WIDE[i][0] + ';--by:' + WIDE[i][1] + '">' +
          (here ? '<div class="stander">' + LW.mascot('default') + '</div>' : '') +
          '<a class="node" href="#level-' + key + '" aria-label="Level ' + level.level + ', ' + esc(level.title) + ', ' +
          (soon ? 'coming soon' : { done: 'passed', open: here ? 'your current level' : 'open', locked: 'locked' }[state]) + '">' + rock(i) +
          '<span class="rock-words" aria-hidden="true"><b class="level-name">' + level.level + '</b><span>' + esc(level.title) + '</span>' + (soon ? '<small>Coming soon</small>' : '') + '</span>' +
          (state === 'open' ? '' : '<span class="badge" aria-hidden="true">' + icon(state === 'done' ? 'check' : 'lock') + '</span>') + '</a></li>';
      }).join('');
      show('levels',
        '<div class="levels-head"><h1 class="level-name">Hi, ' + esc(api.session.name || 'there') + '!</h1><div class="chips">' +
        '<span class="chip">' + icon('flame') + '<b>' + p.daily_streak + '</b> day streak</span>' +
        '<span class="chip">' + icon('star') + '<b>' + num(p.total_points) + '</b> XP</span></div></div>' +
        (message ? '<p class="notice" role="status">' + esc(message) + '</p>' : '') +
        '<div class="trail' + (waterArt ? ' painted' : '') + '"><svg class="sea" aria-hidden="true"></svg>' +
        Object.keys(SIGNS).map(function (name) { return '<div class="sign sign-' + name + '" aria-hidden="true">' + SIGNS[name] + '</div>'; }).join('') + '<ol>' + nodes + '</ol></div>');
      findWaterArt();
      drawSea();
      LW.fit({ after: drawSea });
    }
  }

  // ---------- A level's own page, opened from the map. Anyone logged in can read it; only the button depends on progress. ----------

  var introKey = '';

  function renderIntroTop() {
    top.className = 'hud intro-top';
    top.innerHTML = '<a class="icon-btn back" href="#levels" aria-label="Back to the map">' + icon('arrow') + '</a>' + soundButton();
  }

  function introPage(key) {
    var level = content.byKey(key), p = progress(), mine = p.levels[key] || {}, total = (level.slots || level.questions).length;
    var facts = [[total, 'questions'], [config.timers[key] + 's', 'each'], [config.unlockPercent + '%', 'to pass']];
    if (mine.best) facts.push([mine.best + '%', 'your best']);
    var button = !total ? '<button type="button" class="btn-primary" disabled>Coming soon</button>'
      : !isOpen(p, key) ? '<button type="button" class="btn-primary" disabled>Pass Level ' + content.playable[PLAYABLE.indexOf(key) - 1].level + ' first</button>'
        : mine.passed ? '<button type="button" class="btn-primary retake" data-play="' + key + '">Retake</button>'
          : '<button type="button" class="btn-primary" data-play="' + key + '">Start ' + icon('arrow') + '</button>';
    return '<p class="kicker">Level ' + level.level + '</p><h1 class="level-name">' + esc(level.title) + '</h1>' +
      '<p class="lede">' + esc(level.intro.hook) + '</p>' +
      '<h2>You\'ll learn</h2><ul class="learn-list">' + level.intro.learn.map(function (point) { return '<li>' + icon('check') + esc(point) + '</li>'; }).join('') + '</ul>' +
      leoRoom(leo('default', level.intro.leo)) +
      (total ? '<ul class="facts">' + facts.map(function (f) { return '<li><b>' + f[0] + '</b> ' + f[1] + '</li>'; }).join('') + '</ul>' : '') + dock(button);
  }

  function renderIntro(key) {
    if (!api.session.id) { swapTo('#login'); return; }
    introKey = key;
    var html = introPage(key);
    show('intro', html);
    // Fresh progress can open the level or change the best score.
    sync().then(function () {
      if (screen === 'intro' && introKey === key && !run && introPage(key) !== html) show('intro', introPage(key));
    }).catch(function (e) {
      if (e.code === 'login_needed' && screen === 'intro') { signOut(); location.hash = '#login'; }
    });
  }

  // ---------- Leaderboard ----------

  var TABS = [['1', 'Level 1'], ['2', 'Level 2'], ['3', 'Level 3'], ['4', 'Level 4'], ['overall', 'Overall']];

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
          : '<div class="empty"><div class="leo-face">' + LW.mascot('default') + '</div><p>No XP here yet. Finish a level to be the first.</p></div>');
    } catch (e) {
      if (e.code === 'login_needed') { signOut(); renderNav(); if (screen === 'leaderboard') loadBoard(); return; }
      html = '<div class="empty"><div class="leo-face">' + LW.mascot('nervous') + '</div><p>' +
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
    var attemptNo = attemptsOf(p, key) + 1;
    start({ level: rules.servedLevel(content.byKey(key), attemptNo), attemptNo: attemptNo });
  }

  // Its own questions, always in the same order. No thinking lines and no tip screens. Practice only: nothing is saved.
  function startPro() { start({ pro: true, attemptNo: 1, level: content.pro }); }

  function start(settings) {
    run = Object.assign({ index: 0, phase: 'question', answers: {}, combo: 0, points: 0 }, settings);
    result = null;
    LW.loadMascots();
    if (soundOn) ['good', 'great', 'perfect'].forEach(loadClip);
    if (location.hash === '#play') askQuestion(); else location.hash = '#play';
  }
  function seconds() { return run.pro ? config.proTimers[question().table ? 'table' : 'normal'] : config.timers[run.level.key]; }

  function question() { return run.level.questions[run.index]; }

  // "keys" is the order to show them in, if it is not A to D.
  function optionList(item, name, keys) {
    return (keys || ['A', 'B', 'C', 'D']).map(function (key, i) {
      return '<label class="option" data-key="' + key + '"><input type="radio" name="' + name + '" value="' + key + '"><span class="letter">' + 'ABCD'[i] + '</span><span>' + esc(item.options[key]) + '</span></label>';
    }).join('');
  }
  // A question can have line breaks, and a small table under it.
  function asked(text) { return esc(text).replace(/\n/g, ' <br>'); }
  function table(t) {
    function cells(row, tag) { return row.map(function (c, i) { return i ? '<' + tag + '>' + esc(c) + '</' + tag + '>' : '<th scope="row">' + esc(c) + '</th>'; }).join(''); }
    return '<table class="data"><thead><tr>' + t.head.map(function (h) { return h ? '<th scope="col">' + esc(h) + '</th>' : '<td></td>'; }).join('') + '</tr></thead><tbody>' +
      t.rows.map(function (row, i) { return '<tr' + (i === t.hot ? ' class="hot"' : '') + '>' + cells(row, 'td') + '</tr>'; }).join('') + '</tbody></table>';
  }

  // The tick or cross on an option once it is answered.
  function mark(right) {
    return '<span class="mark">' + icon(right ? 'check' : 'close') + '<span class="sr-only">' + (right ? 'Right answer' : 'Your answer') + '</span></span>';
  }

  function askQuestion() {
    run.phase = 'question';
    run.pair = null;
    run.hurried = false;
    var q = question();
    if (q.pair) { askPair(q); return; }
    var says = run.pro ? (run.index ? '' : line('proStart')) : line('thinking', { timed: true, seconds: seconds() });
    var turnMs = show('question',
      '<form class="question" novalidate><fieldset><legend><h1>' + asked(q.question) + '</h1></legend>' + (q.table ? table(q.table) : '') +
      '<div class="options">' + optionList(q, 'answer') + '</div></fieldset>' +
      leoRoom(leo(run.index ? 'thinking' : 'default', says), ' id="leo" role="status"') + // he settles in before he starts thinking
      dock(arrowButton('Check my answer', 'type="submit"')) + '</form>');

    var form = $('form');
    form.onchange = unsayPickFirst;
    lockOnSubmit(form, picked, answer, explain);
    keepRoom(leo('happy', longest(['thinking', 'lastSeconds', 'right', 'combo', 'wrong', 'timeUp']), 'bad'));
    startTimer(seconds(), turnMs);
  }

  // The option picked so far, or null. It can be changed until it is locked.
  function picked() {
    if (run.pair) return pairPick();
    var input = $('.question input:checked');
    return input && input.value;
  }
  // The same wherever there is something to answer. The first press of the arrow locks the answer for good, the next one
  // moves on. pick() gives the answer so far, lock(answer) shows right or wrong, go() moves on.
  function lockOnSubmit(form, pick, lock, go, ask) {
    lockedAt = 0;
    form.onsubmit = function (event) {
      event.preventDefault();
      if (lockedAt) { if (Date.now() - lockedAt > 400) go(); return; } // a double tap must not skip the right answer
      var choice = pick();
      if (choice) lock(choice); else (ask || sayPickFirst)();
    };
  }
  // Leo asks for an answer, and goes back to what he was saying once there is one.
  var PICK_FIRST = 'Pick an answer first', saidBefore = '';
  function sayPickFirst() {
    var bubble = $('#leo .bubble');
    if (bubble.textContent !== PICK_FIRST) saidBefore = bubble.hidden ? '' : bubble.textContent;
    say(PICK_FIRST);
    void bubble.offsetWidth; // restart the shake
    bubble.classList.add('shake');
    LW.checkFit();
  }
  function unsayPickFirst() {
    var bubble = $('#leo .bubble');
    if (bubble.textContent !== PICK_FIRST) return;
    say(saidBefore);
    bubble.hidden = !saidBefore;
  }
  // Locks the options and shows the right one, and the picked one if that was wrong.
  function markOptions(right, choice, extra) {
    all('.option').forEach(function (el) {
      el.querySelector('input').disabled = true;
      if (el.dataset.key === right) {
        el.classList.add('right');
        el.insertAdjacentHTML('beforeend', mark(true) + (extra || ''));
        if (right === choice) el.classList.add('pop');
      } else if (el.dataset.key === choice) markWrong(el);
    });
  }

  // ---------- A question with two boxes: pick a hypothesis and a solution, then check both at once ----------

  var BOXES = ['Hypothesis', 'Solution'];

  function askPair(q) {
    // For each box: its four choices in a mixed order, and the one picked. "at" is the box whose choices are showing.
    run.pair = { at: 0, boxes: BOXES.map(function (name, i) {
      var texts = {};
      Object.keys(q.options).forEach(function (key) { texts[key] = q.options[key].split(' → ')[i]; });
      return { name: name, options: texts, keys: shuffle(Object.keys(texts)), picked: '' };
    }) };
    var pair = run.pair;
    var turnMs = show('question',
      '<form class="question" novalidate><fieldset><legend><h1>' + asked(q.question) + '</h1></legend><ol class="pair"></ol>' +
      '<div class="pools">' + pair.boxes.map(function (box, i) {
        return '<div class="options" role="group" aria-label="' + box.name + '">' + optionList(box, 'answer' + i, box.keys) + '</div>';
      }).join('') + '</div></fieldset>' +
      leoRoom(leo(run.index ? 'thinking' : 'default', ''), ' id="leo" role="status"') +
      dock(arrowButton('Check both answers', 'type="submit"')) + '</form>');
    fillBoxes();
    var form = $('form'), pools = all('.pools .options');
    form.onchange = function (event) {
      pair.boxes[pools.indexOf(event.target.closest('.options'))].picked = event.target.value;
      unsayPickFirst();
      fillBoxes();
      LW.checkFit();
    };
    form.onclick = function (event) {
      var box = event.target.closest('[data-box]');
      if (box) { pair.at = Number(box.dataset.box); fillBoxes(); $('[data-box="' + pair.at + '"]').focus({ preventScroll: true }); return; }
      // A tapped choice brings up the other box, if that one is still empty. Arrow keys (detail 0) stay, to look through the choices.
      if (!event.detail || !event.target.closest('.option')) return;
      setTimeout(function () {
        var other = 1 - pair.at;
        if (!run || run.pair !== pair || run.phase !== 'question' || !pair.boxes[pair.at].picked || pair.boxes[other].picked) return;
        pair.at = other;
        fillBoxes();
      }, 300);
    };
    lockOnSubmit(form, picked, answer, explain);
    keepRoom(leo('happy', longest(['lastSeconds', 'right', 'combo', 'wrong', 'timeUp']), 'bad'));
    startTimer(seconds(), turnMs);
  }
  // Both letters, or null while a box is still empty.
  function pairPick() {
    var picks = run.pair.boxes.map(function (b) { return b.picked; });
    return picks.every(Boolean) ? picks.join('') : null;
  }
  // The two boxes, and the choices for the open one. Once locked: what was picked in each box, and the right answer under a wrong one.
  function fillBoxes() {
    var over = run.phase !== 'question', right = question().correct, pair = run.pair;
    function row(state, name, text) {
      return '<li class="' + state + '"><small>' + name + '</small><span>' + esc(text) + '</span>' + icon(state === 'filled' ? 'check' : 'close') +
        '<span class="sr-only">' + (state === 'filled' ? 'Right' : 'Wrong') + '</span></li>';
    }
    $('.pair').classList.toggle('over', over);
    $('.pair').innerHTML = pair.boxes.map(function (b, i) {
      if (!over) {
        return '<li class="' + (i === pair.at ? 'now' : '') + '"><button type="button" data-box="' + i + '"' + (i === pair.at ? ' aria-current="true"' : '') + '><small>' + b.name + '</small><span>' +
          (b.picked ? esc(b.options[b.picked]) : '…') + '</span></button></li>';
      }
      if (b.picked === right) return row('filled', b.name, b.options[right]);
      return row('missed', b.name, b.picked ? b.options[b.picked] : 'No answer') + row('filled', 'Correct', b.options[right]);
    }).join('');
    all('.pools .options').forEach(function (pool, i) { pool.classList.toggle('away', over || i !== pair.at); });
  }

  // Fits the page as if the feedback were already there, so nothing changes size when it arrives.
  function keepRoom(tallest) {
    LW.fit({ probe: function () {
      var box = $('#leo'), before = Array.from(box.childNodes);
      box.innerHTML = tallest;
      return function () { box.replaceChildren.apply(box, before); };
    } });
  }

  // Changes his pose without replaying his entrance.
  function pose(name) {
    main.querySelectorAll('#leo .mascot').forEach(function (img) {
      if (img.getAttribute('src') !== LW.mascotSrc(name)) img.src = LW.mascotSrc(name);
    });
  }
  function say(text) {
    var bubble = $('#leo .bubble');
    bubble.className = 'bubble says';
    bubble.hidden = false;
    bubble.textContent = text;
  }

  // The clock starts once the page has finished turning, so the learner always gets the full time.
  function startTimer(seconds, waitMs) {
    clearInterval(run.timer);
    var playing = run;
    run.ends = Date.now() + waitMs + seconds * 1000;
    function tick() {
      if (run !== playing) { clearInterval(playing.timer); return; }
      var end = run.ends;
      var left = Math.min(seconds, Math.max(0, Math.ceil((end - Date.now()) / 1000)));
      var el = document.getElementById('timer');
      if (el) {
        el.querySelector('b').textContent = left + 's';
        el.classList.toggle('low', left <= config.lastSeconds);
        var settling = !run.index && end - Date.now() > (seconds - config.settleSeconds) * 1000;
        if (end - Date.now() <= seconds * 1000) pose(left <= config.lastSeconds ? 'nervous' : settling ? 'default' : 'thinking');
        if (left <= config.lastSeconds && !run.hurried) { run.hurried = true; say(line('lastSeconds')); }
      }
      if (Date.now() >= end) {
        answer(picked()); // an option picked but not locked still counts
      }
    }
    run.timer = setInterval(tick, 200);
    tick();
  }

  // One answer to each question. choice is null when time ran out with nothing picked.
  function answer(choice) {
    clearInterval(run.timer);
    var q = question(), ok = choice === rules.rightPick(q), before = livePoints();
    run.answers[q.id] = choice;
    run.phase = 'feedback';
    lockedAt = Date.now();
    if (ok) run.points += rules.questionPoints(run.combo);
    run.combo = ok ? run.combo + 1 : 0;
    var earned = livePoints() - before, onARoll = run.combo >= config.rowForCelebrating;

    if (q.pair) fillBoxes(); // its boxes show the result
    else markOptions(q.correct, choice, ok && !run.pro ? '<span class="xp-float">+' + earned + ' XP</span>' : '');
    $('#leo').innerHTML = ok
      ? leo(onARoll ? 'celebrating' : 'happy', line(onARoll ? 'combo' : 'right', { three: run.combo === 3 }), 'good')
      : choice ? leo('supportive', line('wrong', { why: true }), 'bad') : leo('asleep', line('timeUp'), 'late');
    var button = $('[type=submit]');
    button.setAttribute('aria-label', 'See why');
    button.focus({ preventScroll: true });
    renderHud();
    countUp(document.getElementById('xp'), before, livePoints());
    var bar = top.querySelector('.bar i'), full = bar.style.width;
    bar.style.width = (run.index / run.level.questions.length) * 100 + '%';
    void bar.offsetWidth; // let the browser see the old width, so the bar slides to the new one
    bar.style.width = full;
    LW.checkFit();
    answerSound(ok);
  }
  function markWrong(el) {
    el.classList.add('wrong', 'shake');
    el.insertAdjacentHTML('beforeend', mark(false));
  }

  var FUNNEL = [['spend', 'Spend'], ['impressions', 'Impressions'], ['clicks', 'Clicks'], ['conversions', 'Conversions']];

  // Gems stand for impressions: yellow, red, blue, green.
  var GEMS = ['#FFD21F', '#F0533F', '#3E8EED', '#4DB848'];
  function gem(x, y, r, i) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + GEMS[i % 4] + '" stroke="#1B2A4A" stroke-width="1.5"/>' +
      '<circle cx="' + (x - r * 0.3) + '" cy="' + (y - r * 0.35) + '" r="' + r * 0.25 + '" fill="#FFF" opacity=".8"/>';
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
      '<path d="M68 48C22 72 4 164 46 164H134C176 164 158 72 112 48Z" fill="none" stroke="#1B2A4A" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M68 42L56 16Q68 24 78 14Q90 24 102 14Q112 24 124 16L112 42Z" fill="#B9E3E5" stroke="#1B2A4A" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="62" y="40" width="56" height="10" rx="5" fill="#2F8389" stroke="#1B2A4A" stroke-width="2.5"/>' +
      '<path d="M118 45Q132 44 142 36M118 46Q150 54 164 88" fill="none" stroke="#1B2A4A" stroke-width="2"/>' +
      '<rect x="140" y="20" width="96" height="30" rx="7" fill="#FFF" stroke="#1B2A4A" stroke-width="2.5"/><text x="188" y="41" text-anchor="middle" font-size="16" font-weight="500" fill="#1B2A4A">' + esc(tag) + '</text>' +
      '<path d="M156 104L170 86H232V122H170Z" fill="#FFE23D" stroke="#1B2A4A" stroke-width="2.5" stroke-linejoin="round"/><circle cx="170" cy="104" r="3" fill="#FFF" stroke="#1B2A4A" stroke-width="1.5"/>' +
      '<text x="203" y="111" text-anchor="middle" font-size="21" font-weight="500" fill="#1B2A4A">' + esc(price) + '</text></svg>';
  }
  // CPM on one page: a line, the jar, a line.
  function jar(v) {
    return '<div class="jar"><p class="gem-label">' + marked(v.top) + '</p>' + bagOfGems(v.tag, v.price) +
      '<p class="total">' + '<span>' + marked(v.bottom) + '</span><span>' + esc(v.formula) + '</span></p></div>';
  }

  function visual(v) {
    if (v.type === 'jar') return jar(v);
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
    if (v.type === 'table') html = table(v);
    else if (v.type === 'boxes') {
      html = '<div class="boxes">' + v.boxes.map(function (b) {
        return '<section><h2>' + esc(b[0]) + '</h2><ul>' + b.slice(1).map(function (m) { return '<li><b>' + esc(m[0]) + '</b> ' + esc(m[1]) + '</li>'; }).join('') + '</ul></section>';
      }).join('') + '</div>';
    } else if (v.type === 'rows') {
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
    return html + (v.total ? '<p class="total">' + marked(v.total) + '</p>' : '');
  }

  // Each reading with its colour, its word and the range it falls in, so colour is never the only clue.
  function healthCheck(readings) {
    var WORDS = { healthy: 'Healthy', watch: 'Watch', fix: 'Fix' };
    return '<section class="health" aria-label="Is that good?">' + Object.keys(readings).map(function (metric) {
      var h = rules.health(metric, readings[metric]);
      return '<div class="reading"><b>' + metric + ' ' + readings[metric] + config.health[metric].unit + '</b><ul>' + Object.keys(h.ranges).map(function (state) {
        return '<li class="hue ' + state + (state === h.state ? ' on" aria-current="true' : '') + '"><b>' + WORDS[state] + '</b> ' + h.ranges[state] + '</li>';
      }).join('') + '</ul></div>';
    }).join('') + '<p>A rough guide. It depends on industry, price and audience.</p></section>';
  }

  // The hand-drawn line under an explanation title.
  var UNDERLINE = '<svg class="underline" viewBox="0 0 220 9" preserveAspectRatio="none" aria-hidden="true"><path d="M2 5.5C40 2.5 78 3 112 4.6S186 6.4 218 2.8"/></svg>';

  function explain() {
    run.phase = 'explain';
    explanation(question(), nextLabel(), next_);
  }
  // Also used by the walkthrough. A question marked for it in content.js gets a "Leo's tip" screen before moving on.
  function explanation(q, nextText, onNext) {
    var e = q.explain, brief = content.levelOf(q).brief || e.brief;
    show('explain',
      '<div class="explain-head">' + leoRoom(leo('explaining', e.leo)) + '<div><h1><span>' + esc(e.title) + UNDERLINE + '</span></h1>' +
      (e.lead ? '<p class="lede">' + marked(e.lead) + '</p>' : '') + '</div></div>' +
      '<div class="explain-body' + (brief ? ' wide' : '') + '"><div class="visual">' + visual(e.visual) + '</div>' +
      (brief ? '' : '<div class="working"><h2>Formula</h2>' + e.formula.map(function (f) { return '<p><b>' + marked('*' + f.replace(' =', '* =')) + '</b></p>'; }).join('') +
        '<h2>Working</h2>' + e.working.map(function (w) { return '<p>' + esc(w) + '</p>'; }).join('') + '</div>') + '</div>' +
      dock(arrowButton(e.tipScreen ? 'Next' : nextText, 'type="button" data-next')));
    $('[data-next]').onclick = e.tipScreen ? function () { tipScreen(e, nextText, onNext); } : onNext;
    LW.fit();
  }

  function tipScreen(e, nextText, onNext) {
    show('tip', leoRoom('<div class="leo-face">' + LW.mascot('happy') + '</div>') + (e.health ? healthCheck(e.health) : '') +
      '<div class="tip-words"><h1>Leo\'s tip</h1><p>' + esc(e.tip) + '</p></div>' +
      dock(arrowButton(nextText, 'type="button" data-next')));
    $('[data-next]').onclick = onNext;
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

  // Level 1: put the eight metrics in funnel order. One answer, checked when all eight are in. No points.
  function activity() {
    run.phase = 'activity';
    var steps = content.journey, placed = steps.map(function () { return ''; }), at = 0; // at is the open slot, -1 when all are filled
    var metrics = shuffle(steps.map(function (s) { return s[0]; }));
    show('activity',
      '<form novalidate><p class="kicker">User journey · just for practice, no XP</p><h1>Put the 8 metrics in order</h1>' +
      '<div class="journey"><div><div class="clue card" role="status"></div><div class="pool">' + metrics.map(function (m) {
        return '<button type="button" class="btn-outline" data-metric="' + esc(m) + '">' + esc(m) + '</button>';
      }).join('') + '</div></div><ol class="slots"></ol></div>' +
      dock(arrowButton('Check my order', 'type="submit"')) + '</form>');

    var clue = $('.clue'), slots = $('.slots'), form = $('form'), next = $('[type=submit]');
    function draw(title) {
      slots.innerHTML = placed.map(function (m, i) {
        return '<li class="' + (i === at ? 'now' : m ? 'set' : '') + '"><button type="button" data-slot="' + i + '"><span>' + (i + 1) + '</span><span>' + esc(m) + '</span></button></li>';
      }).join('');
      all('[data-metric]').forEach(function (b) { b.hidden = placed.indexOf(b.dataset.metric) >= 0; });
      clue.innerHTML = at < 0 ? '<b>All 8 are in</b><p>Tap one to change it, or press the arrow.</p>'
        : '<b>' + (title || 'Step ' + (at + 1) + ' of ' + steps.length) + '</b><p>' + esc(steps[at][1]) + '</p>';
      LW.checkFit();
    }
    form.onclick = function (event) {
      var metric = event.target.closest('[data-metric]'), slot = event.target.closest('[data-slot]');
      if (lockedAt || !(metric || slot)) return;
      if (metric) {
        placed[at] = metric.dataset.metric;
        at = placed.indexOf('', at) >= 0 ? placed.indexOf('', at) : placed.indexOf('');
      } else {
        at = Number(slot.dataset.slot);
        placed[at] = ''; // back among the choices
      }
      draw();
      if (!event.detail) ($('[data-metric]:not([hidden])') || next).focus({ preventScroll: true }); // the keyboard keeps its place
    };
    lockOnSubmit(form, function () { return at < 0; }, function () {
      var ok = placed.every(function (m, i) { return m === steps[i][0]; });
      lockedAt = Date.now();
      slots.innerHTML = steps.map(function (s, i) {
        var right = placed[i] === s[0];
        return '<li class="' + (right ? 'filled' : 'missed') + '"><span>' + (i + 1) + '</span><span>' +
          (right ? '' : '<span class="sr-only">Wrong. You put </span><s>' + esc(placed[i]) + '</s><span class="sr-only">. Correct: </span>') + esc(s[0]) + '</span>' + icon(right ? 'check' : 'close') + '</li>';
      }).join('');
      $('.pool').remove();
      clue.classList.remove('card');
      clue.innerHTML = '<div class="leo">' + (ok ? leo('happy', line('right'), 'good', COMPARE) : leo('supportive', line('wrong'), 'bad', COMPARE)) + '</div>';
      next.setAttribute('aria-label', 'Next question');
      next.focus({ preventScroll: true });
      LW.checkFit();
      answerSound(ok);
    }, advance, function () { draw(PICK_FIRST); });
    draw();
  }
  var COMPARE = '<p>Compare each step with the next to see where people drop off.</p>';

  // ---------- Results ----------

  function finish() {
    var finished = run, key = finished.level.key;
    clearInterval(finished.timer);
    var attemptKey = finished.pro ? '' : api.queueResult(key, finished.answers);
    var mine = result = {
      level: finished.level, pro: finished.pro, attemptNo: finished.attemptNo, missed: {},
      grade: rules.gradeLevel(finished.level, finished.answers, finished.attemptNo),
      status: finished.pro ? '' : 'Saving…'
    };
    // The question behind each "To work on" chip: the first one missed on that metric.
    finished.level.questions.forEach(function (q) {
      if (finished.answers[q.id] !== rules.rightPick(q) && !mine.missed[q.topic]) mine.missed[q.topic] = q;
    });
    var after = finished.pro ? null : levelAfter(key);
    mine.line = line(mine.grade.passed ? 'cleared' : 'below', { unlocked: Boolean(after) && !isOpenBefore(after.key, key) });
    mine.bonus = finished.pro ? 0 : rules.chestBonus(mine.grade, attemptKey);
    mine.streak = streakNow();
    run = null;
    location.hash = '#results';
    if (finished.pro) return;
    var entrance = new Promise(function (done) { setTimeout(done, 1200); }); // let it finish before any redraw

    sync().then(function (saved) {
      var reply = saved[attemptKey];
      if (reply) { mine.attemptNo = reply.attempt_no; mine.grade.points = reply.points - mine.bonus; }
      mine.streak = player.daily_streak;
      mine.status = '';
    }).catch(function (e) { mine.status = saveMessage(e); })
      .then(function () { return entrance; })
      .then(function () {
        if (result !== mine) return;
        if (screen === 'results') renderResults(); else if (screen === 'review') renderReview();
      });
  }

  // Was the next level already open before this one was passed just now?
  function isOpenBefore(nextKey, key) {
    var old = player && player.levels;
    return Boolean(old && (old[nextKey] || (old[key] && old[key].passed)));
  }

  // The streak including the level just finished, before the server has confirmed it.
  function streakNow() {
    if (!player) return 1;
    return player.played_today ? player.daily_streak : player.daily_streak + 1;
  }

  function chips(title, className, topics, empty, tap) {
    return '<section class="card ' + className + '"><h2>' + title + '</h2>' +
      (topics.length ? (tap ? '<p>Tap one to practise it.</p>' : '') + '<ul>' + topics.map(function (t) {
        return '<li>' + (tap ? '<button type="button" class="topic" data-practise="' + esc(t) + '">' + (result.pro ? '<span>' + esc(t) + '<small>' + levelFor(t) + '</small></span>' : esc(t)) + ' ' + icon('arrow') + '</button>' : '<span class="topic">' + icon('check') + esc(t) + '</span>') + '</li>';
      }).join('') + '</ul>' : '<p>' + empty + '</p>') + '</section>';
  }

  // After a Pro challenge: the level that teaches what was missed.
  function levelFor(topic) {
    var level = content.byKey(String(result.missed[topic].level));
    return 'Practise Level ' + level.level + (level.questions.length ? '' : ' (coming soon)');
  }

  function resultXp() { return result.grade.points + result.bonus; }

  function renderResults() {
    if (!result) { swapTo('#start'); return; }
    var g = result.grade, p = progress(), pro = result.pro;
    var next = pro ? null : levelAfter(result.level.key);
    var first = !result.seen;
    result.seen = true;
    var onward = next && (g.passed || isOpen(p, next.key)) ? '<button type="button" class="btn-primary" data-forward data-play="' + next.key + '">Next: ' + esc(next.title) + ' ' + icon('arrow') + '</button>' : '';
    var again = '<button type="button" class="' + (onward ? 'link' : 'btn-primary') + '" ' + (pro ? 'data-pro>New challenge' : 'data-play="' + result.level.key + '">Play again') + '</button>';
    var turnMs = show('results',
      '<div class="results-head">' + (lessMotion() ? confetti() : '') +
      '<div class="results-top"><div><p class="kicker"><span class="level-name">' + esc(pro ? result.level.name : result.level.level + '. ' + result.level.title) + '</span></p>' +
      '<h1>' + (g.percentage === 100 ? 'Perfect score!' : pro ? 'Challenge done!' : g.passed ? 'You passed!' : 'Almost there') + '</h1>' +
      '<p>' + g.correct + ' of ' + g.total + ' right.' + (g.passed || pro ? '' : ' ' + (next ? esc(next.title) + ' opens' : 'You pass') + ' at ' + config.unlockPercent + '%.') + '</p></div>' +
      '<dl><div class="ring" style="--score:' + g.percentage + '%"><dt>Score</dt><dd><span id="score">' + g.percentage + '</span>%</dd></div></dl></div>' +
      leoRoom(leo(g.passed ? 'trophy' : 'determined', result.line)) + '</div>' +
      (!pro && g.passed ? '<div id="chest">' + chest() + '</div>' : '') +
      (result.status ? '<p class="notice" role="status">' + esc(result.status) + '</p>' : '') +
      '<a class="link see-more" href="#review">See what to work on</a>' +
      dock((onward || again) + '<div class="under">' + (onward ? again : '') + '<a class="link" href="#levels">All levels</a></div>'));
    if (!first) return;
    if (turnMs) $('#score').textContent = '0';
    setTimeout(function () {
      if (screen !== 'results') return;
      celebrate(resultSound(g.percentage)); // every finished level is celebrated, whatever the score
      confettiFall();
      if (turnMs) countUp($('#score'), 0, g.percentage);
    }, turnMs);
  }

  // Opened from the results: what to work on, what is mastered and the other numbers.
  function renderReview() {
    if (!result) { swapTo('#start'); return; }
    var g = result.grade, hidden = !result.pro && g.passed && !result.chestOpen; // the XP waits in the chest
    show('review', '<h1>What to work on</h1>' +
      '<div class="topics" data-wrap>' + chips('To work on', 'work-on', g.to_work_on, 'Nothing. You got everything right!', true) +
      chips('Mastered', 'mastered', g.mastered, 'Nothing here yet. Your next try can change that.') + '</div><dl class="stats">' +
      (result.pro ? '' : '<div><dt>XP earned</dt><dd' + (hidden ? ' aria-label="In the chest">?' : '>' + num(resultXp())) + '</dd></div>' +
        '<div><dt>Streak</dt><dd>' + plural(result.streak, 'day') + '</dd></div>') +
      '<div><dt>Best combo</dt><dd>' + g.best_combo + '</dd></div></dl>' + leafButtons() +
      dock('<a class="btn-primary" href="#results">Back to results</a>'));
    LW.fit({
      items: all('.topics > section, .stats'), part: result.part,
      changed: function (part, total) { result.part = part; leafChanged(part, total); }
    });
  }

  // The treasure chest of a passed level. Its XP is already saved, so leaving it shut loses nothing.
  function chest() {
    var open = result.chestOpen;
    var art = '<svg viewBox="0 0 96 84" aria-hidden="true"><g stroke="#1B2A4A" stroke-width="4" stroke-linejoin="round">' +
      (open
        ? '<path d="M14 40L8 18Q48 0 88 18L82 40Z" fill="#8A4B1F"/><path d="M18 42Q48 22 78 42Z" fill="#FFE23D"/><circle cx="36" cy="36" r="6" fill="#FFC81F" stroke-width="2.5"/><circle cx="52" cy="32" r="6" fill="#FFC81F" stroke-width="2.5"/><circle cx="64" cy="37" r="6" fill="#FFC81F" stroke-width="2.5"/>'
        : '<path d="M12 42V32Q12 12 34 12H62Q84 12 84 32V42Z" fill="#C97B34"/>') +
      '<rect x="12" y="42" width="72" height="36" rx="5" fill="#C97B34"/><path d="M28 42V78M68 42V78" fill="none"/><rect x="41" y="36" width="14" height="18" rx="3" fill="#FFC81F"/></g></svg>';
    return open
      ? '<p class="chest open" role="status">' + art + '<span><b>+<span id="chest-xp">' + num(resultXp()) + '</span> XP</b>' + (result.bonus ? 'With ' + result.bonus + ' bonus XP inside!' : '') + '</span></p>'
      : '<button type="button" class="chest" data-chest>' + art + '<span><b>Your treasure</b>Tap to open it</span></button>';
  }
  function openChest() {
    result.chestOpen = true;
    $('#chest').innerHTML = chest();
    LW.checkFit();
    countUp($('#chest-xp'), 0, resultXp());
    play('chest');
  }

  // ---------- "To work on": smaller steps or the explanation, then the question itself. One answer each. ----------

  function practise(topic) {
    var q = result && result.missed[topic];
    if (!q) return;
    var steps = q.steps || [];
    practice = { topic: topic, question: q, steps: steps, at: 0, total: (steps.length || 1) + 1 };
    LW.loadMascots();
    practisePart();
  }
  function practisePart() {
    var q = practice.question, step = practice.steps[practice.at];
    function onward() { practice.at += 1; practisePart(); }
    if (step) {
      practiceQuestion({
        about: q.question, ask: step.ask, says: line('step'), next: 'Next', onNext: onward, options: step.options, right: step.answer
      });
    } else if (practice.at < practice.total - 1) {
      explanation(q, 'Next question', onward);
    } else {
      practiceQuestion({
        ask: q.question, says: line('thinking'), next: 'Back to the list', onNext: endPractice, question: q,
        options: Object.keys(q.options).map(function (key) { return q.options[key]; }), right: q.options[q.correct],
        onAnswer: function (ok) {
          if (!ok) return;
          var g = result.grade;
          g.to_work_on = g.to_work_on.filter(function (t) { return t !== practice.topic; });
          g.mastered = g.mastered.concat(practice.topic);
        }
      });
    }
  }
  function endPractice() {
    practice = null;
    renderReview();
  }

  // One question without a clock or XP.
  function practiceQuestion(o) {
    var texts = shuffle(o.options), item = { options: {} }, keys = texts.map(function (text, i) { item.options['ABCD'[i]] = text; return 'ABCD'[i]; });
    show('walk',
      '<form class="question" novalidate><div class="ask">' + (o.about ? '<p class="about-question">' + esc(o.about) + '</p>' : '') + '<h1>' + asked(o.ask) + '</h1>' + (o.question && o.question.table ? table(o.question.table) : '') +
      '<div class="options" role="radiogroup" aria-label="' + esc(o.ask) + '">' + optionList(item, 'answer', keys) + '</div></div>' + leoRoom(leo('thinking', o.says), ' id="leo" role="status"') +
      dock(arrowButton('Check my answer', 'type="submit"')) + '</form>');
    var form = $('form');
    form.onchange = unsayPickFirst;
    lockOnSubmit(form, function () { var input = $('.option input:checked'); return input && input.value; }, function (choice) {
      var ok = item.options[choice] === o.right;
      lockedAt = Date.now();
      markOptions(keys[texts.indexOf(o.right)], choice);
      if (o.onAnswer) o.onAnswer(ok);
      $('#leo').innerHTML = ok ? leo('happy', line(o.question ? 'mastered' : 'right'), 'good') : leo('supportive', line('wrong'), 'bad');
      var next = $('[type=submit]');
      next.setAttribute('aria-label', o.next);
      next.focus({ preventScroll: true });
      LW.checkFit();
      answerSound(ok);
    }, o.onNext);
    keepRoom(leo('happy', longest(['right', 'wrong', 'mastered']), 'bad'));
  }

  // ---------- Moving between screens ----------

  // The page corner does the same as this page's forward button. It never picks or submits an answer.
  LW.nextPage = function () {
    if (turnLeaf(1)) return true;
    var button = null;
    if (screen === 'home' || screen === 'hello') button = $('.btn-primary');
    else if (screen === 'story') button = $('[data-story-next]');
    else if (screen === 'results') button = $('[data-forward]');
    else if (screen === 'intro') button = $('[data-play]');
    else if (screen === 'explain' || screen === 'tip') button = $('[data-next]');
    else if (lockedAt && (screen === 'question' || screen === 'activity' || screen === 'walk')) button = $('[type=submit]');
    if (button) button.click();
    return Boolean(button);
  };

  // The bottom-left corner: the page before this one. Returns false when there is none. During a quiz and practice it does nothing.
  LW.previousPage = function () {
    if (run || practice) return false;
    if (turnLeaf(-1)) return true;
    if (screen === 'story' && story.page) { turnStory(-1); return true; }
    if (screen === 'story' && story.from === 'hello') { swapTo('#hello'); return true; }
    if (!entry.back) return false;
    history.go(-entry.back);
    return true;
  };

  // "Tap the bottom corners", once on each device. It goes when the page turns, or after about 3 seconds.
  function cornerHint() {
    var hint = document.getElementById('corner-hint');
    if (api.read('learnwise_corner_hint', null)) return;
    api.write('learnwise_corner_hint', 'seen');
    hint.hidden = false;
    setTimeout(function () { hint.classList.add('gone'); }, 3000);
    setTimeout(function () { hint.hidden = true; }, 3400);
  }

  var SCREENS = {
    home: renderHome, about: renderAbout, hello: renderHello, story: openStory, start: renderStart, levels: renderLevels,
    leaderboard: renderLeaderboard, results: renderResults, review: renderReview,
    login: function () { if (api.session.id) swapTo('#start'); else renderLogin('login'); },
    signup: function () { if (api.session.id) swapTo('#start'); else renderLogin('signup'); }
  };

  var leavingTo = '#levels';
  function askToLeave(target) {
    leavingTo = target;
    if (!dialog.open) dialog.showModal();
  }

  function route() {
    var name = location.hash.slice(1) || 'home';
    practice = null;
    if (run) {
      if (name === 'play') { if (['start', 'intro', 'results'].indexOf(screen) >= 0) askQuestion(); return; }
      // Back button or a link pressed in the middle of a level: check first.
      entry = entryAfter('#play');
      shownHash = '#play';
      history.pushState(entry, '', '#play');
      askToLeave('#' + name);
      return;
    }
    if (name === 'play') { swapTo('#start'); return; }
    var level = name.match(/^level-(.+)$/);
    if (level && content.byKey(level[1])) renderIntro(level[1]);
    else (SCREENS[name] || renderHome)();
  }

  document.addEventListener('click', function (event) {
    var el = event.target.closest('button');
    if (!el) return;
    if ('storyNext' in el.dataset) turnStory(1);
    else if ('storyTime' in el.dataset) swapTo('#story');
    else if ('rules' in el.dataset) rulesDialog.showModal();
    else if ('closeRules' in el.dataset) rulesDialog.close();
    else if ('storySkip' in el.dataset) skipStory();
    else if (el.dataset.leaf) turnLeaf(Number(el.dataset.leaf));
    else if (el.dataset.play) startLevel(el.dataset.play);
    else if ('pro' in el.dataset) startPro();
    else if (el.dataset.practise) practise(el.dataset.practise);
    else if ('endPractice' in el.dataset) endPractice();
    else if (el.dataset.tab) pickTab(el.dataset.tab);
    else if ('askLeave' in el.dataset) askToLeave(run && run.pro ? '#start' : '#levels');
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
      el.setAttribute('aria-label', 'Turn sound ' + (soundOn ? 'off' : 'on'));
      el.innerHTML = icon(soundOn ? 'sound' : 'mute');
    } else if ('logout' in el.dataset) {
      signOut();
      result = null;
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

  window.addEventListener('hashchange', function () { trackHistory(); route(); });
  window.addEventListener('beforeunload', function (event) { if (run) event.preventDefault(); });
  window.addEventListener('online', function () { if (api.session.id) sync().catch(function () { /* try again later */ }); });

  if (api.session.id) loadCachedPlayer();
  trackHistory();
  route();
  cornerHint();
})(window.LW);
