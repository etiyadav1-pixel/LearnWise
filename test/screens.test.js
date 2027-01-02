'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const read = file => fs.readFileSync(path.join(__dirname, '..', 'public', file), 'utf8');
const app = read('app.js'), css = read('styles.css');
const vm = require('node:vm');
const { lines } = require('../public/content.js');
const html = read('index.html'), notebook = read('notebook.js');
const body = name => app.split(`function ${name}(`)[1].split('\n  }\n')[0];

test('no line from Leo invites a second chance', () => {
  for (const [moment, list] of Object.entries(lines)) for (const l of list) {
    assert.doesNotMatch(l.text || l, /again|second (chance|run|try)|\btry\b|\bretry|iterate|needs a B/i, moment);
  }
  assert.ok(!('wrongOnce' in lines));
});

test('everything with an answer goes through the same one-answer lock', () => {
  const screens = ['askQuestion', 'askPair', 'practiceQuestion', 'activity'];
  for (const name of screens) {
    const body = app.split(`function ${name}(`)[1].split('\n  }\n')[0];
    assert.match(body, /lockOnSubmit\(form, /, name);
    assert.match(body, /arrowButton\('Check [^']+', 'type="submit"'\)/, name + ': the arrow is never switched off');
  }
  assert.strictEqual(app.match(/lockOnSubmit\(form, /g).length, screens.length + 1); // and the function itself
  assert.doesNotMatch(app, /\btries\b|Try it again/);
});

test('the arrow is only an arrow, always the same blue, with a 48px tap area', () => {
  const rules = [...css.matchAll(/^.*\.go\b[^{]*\{([^}]*)\}/gm)].filter(m => !/:has\(/.test(m[0]));
  assert.strictEqual(rules.length, 1, 'one look: nothing for hover, pressed or switched off');
  for (const part of ['width: 48px', 'height: 48px', 'background: none', 'border: 0', 'color: var(--blue-ink)']) assert.ok(rules[0][1].includes(part), part);
  assert.doesNotMatch(rules[0][1], /shadow|radius/);
  assert.match(app, /<button class="go" /);
  assert.ok(app.includes("'Pick an answer first'"));
});

test('the two ways to play say what they are for', () => {
  assert.ok(app.includes('<span>New to this? Start here.</span>'));
  assert.ok(app.includes("<span>You know more than you think. Let\\'s see!</span>"));
});

test('Home: the new headline, and the tagline under the logo only here', () => {
  const home = body('renderHome');
  assert.ok(home.includes('<h1>Is this ad working? <span class="marker">Learn to tell.</span></h1>'));
  assert.ok(home.includes('From CTR to ROAS, learn what the numbers are telling you, one short quiz at a time.'));
  assert.ok(home.includes('Is a 2% CTR good?') && home.includes('Which ad won?'));
  assert.match(body('renderNav'), /screen === 'home' \? .*class="tagline"/);
  assert.strictEqual(app.match(/class="tagline"/g).length, 1);
});

test('every line Leo can say on Home breaks into two lines of about the same length', () => {
  const twoLines = vm.runInNewContext(`(function twoLines(${body('twoLines')}\n  })`);
  lines.firstVisit.concat(lines.returning).forEach(text => {
    const parts = twoLines(text).split('\n');
    assert.strictEqual(parts.length, 2, text);
    assert.strictEqual(parts.join(' '), text);
    assert.ok(Math.abs(parts[0].length - parts[1].length) <= 12, text);
    assert.ok(Math.max(...parts.map(p => p.length)) <= 32, text);
  });
});

test('About is one page, with the rules in a pop-up that can be closed', () => {
  const about = body('renderAbout');
  assert.doesNotMatch(about, /leafButtons|LW\.fit|What the colours mean|class="hue/);
  for (const words of ['Pocket guide to ad numbers', '*tiny change*', '*know what they mean*', 'CTR 1% → 2% = twice the clicks!', 'for the same impressions',
    'For anyone starting out in performance marketing.', 'data-rules>How to play', 'href="#story"']) assert.ok(about.includes(words), words);
  assert.match(html, /<dialog id="rules-dialog"[\s\S]*data-close-rules aria-label="Close"/);
  const rules = app.split("rulesDialog.querySelector('ul').innerHTML =")[1].split(';\n')[0];
  assert.strictEqual(rules.match(/<li>/g).length, 4);
});

test('the hello screen comes before a story that starts by itself, never before a replay', () => {
  assert.ok(app.includes("location.hash = due ? '#hello' : '#start'"));
  assert.strictEqual(app.match(/'#hello'/g).length, 2); // after a log-in, and the corner on the first page of the story
  assert.match(body('renderHello'), /data-story-time[\s\S]*data-story-skip/);
});

test('the corner does nothing during a quiz or practice, and nothing covers a button', () => {
  assert.match(app.split('LW.previousPage = function () {')[1], /^\s*if \(run \|\| practice\) return false;/);
  const size = Number(notebook.match(/BACK_CORNER = (\d+)/)[1]);
  assert.ok(size >= 48);
  assert.ok(notebook.includes("if (event.target.closest('a, button, input, label')) return;"));
});

test('the way back steps over the quiz, the log-in page and pages that need a log-in', () => {
  const start = app.indexOf('  function nameIn('), end = app.indexOf('  // Numbers each history entry');
  const way = (hashes, id) => {
    const world = { api: { session: { id } }, entry: null, shownHash: '' };
    vm.runInNewContext(app.slice(start, end), world);
    return hashes.map(hash => { world.entry = world.entryAfter(hash); world.shownHash = hash; return world.entry.back; });
  };
  assert.deepStrictEqual(way(['', '#about', '#leaderboard'], null), [0, 1, 1]);
  assert.deepStrictEqual(way(['', '#signup', '#login', '#start', '#levels'], 'x'), [0, 1, 2, 3, 1]);
  assert.deepStrictEqual(way(['#level-1', '#play', '#results', '#review'], 'x'), [0, 1, 2, 1]);
  assert.deepStrictEqual(way(['#level-1', '#play', '#results', '#play', '#results'], 'x'), [0, 1, 2, 3, 4]);
  assert.deepStrictEqual(way(['#login', '#start'], 'x'), [0, 0]);
  assert.deepStrictEqual(way(['#levels', '#login'], null), [0, 0]);
});

test('the corner hint shows once and lets taps through', () => {
  assert.match(html, /id="corner-hint"[^>]*hidden/);
  assert.ok(html.includes('Tap the bottom corners to turn the page.'));
  assert.match(css, /\.corner-hint \{[^}]*pointer-events: none/);
  const hint = body('cornerHint');
  assert.match(hint, /if \(api\.read\('learnwise_corner_hint', null\)\) return;\s*api\.write\('learnwise_corner_hint'/);
  assert.match(hint, /3000/);
});

test('only a device nobody has logged in on goes to "Create your account"', () => {
  const known = stored => {
    const localStorage = { ...stored };
    Object.defineProperties(localStorage, {
      getItem: { value: key => (key in localStorage ? localStorage[key] : null) },
      setItem: { value: (key, v) => { localStorage[key] = String(v); } }, removeItem: { value: key => { delete localStorage[key]; } }
    });
    const window = { LW: {} };
    vm.runInNewContext(read('api-client.js'), { window, localStorage });
    return window.LW.api.knownDevice();
  };
  assert.strictEqual(known({}), false);
  assert.strictEqual(known({ learnwise_audio: 'off', learnwise_corner_hint: 'seen' }), false);
  assert.strictEqual(known({ learnwise_known_device: 'yes' }), true);
  assert.strictEqual(known({ learnwise_student_id: 'x' }), true);
  assert.strictEqual(known({ learnwise_player_x: '{}' }), true, 'someone who logged in before this was added');
  assert.ok(body('renderHome').includes("api.session.id ? 'start' : api.knownDevice() ? 'login' : 'signup'"));
  assert.ok(body('renderNav').includes('href="#login"'));
});

test('main headings are in Fraunces, questions stay in Kalam', () => {
  assert.match(css, /^h1 \{ font-family: var\(--title\);/m);
  assert.match(css, /^\.question h1, \.about-question \{[^}]*var\(--question-font\)/m);
});
