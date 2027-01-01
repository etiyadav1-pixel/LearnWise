'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const read = file => fs.readFileSync(path.join(__dirname, '..', 'public', file), 'utf8');
const app = read('app.js'), css = read('styles.css');
const { lines } = require('../public/content.js');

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
