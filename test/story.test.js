'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PUBLIC = path.join(__dirname, '..', 'public');
const window = { LW: { config: require('../public/config.js') } };
vm.runInNewContext(fs.readFileSync(path.join(PUBLIC, 'story.js'), 'utf8'), { window });

test('Leo says hello first, and the first choice after the story has its own words', () => {
  const { hello, firstChoice, replay, skip } = window.LW.story;
  assert.strictEqual(hello.title, 'Hi, I’m Leo.');
  assert.strictEqual(hello.text.replace('\u00A0', ' '), 'Before we start, I have a story for you.');
  assert.strictEqual(hello.go, 'Story time');
  assert.deepStrictEqual({ ...firstChoice }, {
    title: 'Where do you want to start?', told: 'That’s my story. Now it’s your turn.', skipped: 'Now it’s your turn.'
  });
  assert.deepStrictEqual([replay, skip], ['Replay story', 'Skip']);
});

test('the story has 4 pages, and every panel has words, a description and a picture that exists', () => {
  assert.equal(window.LW.story.pages.length, 4);
  window.LW.story.pages.forEach((page, i) => ['top', 'bottom'].forEach(place => {
    const panel = page[place], where = `page ${i + 1} ${place}`;
    assert.ok(panel.text && panel.alt, `${where} is missing words`);
    assert.ok(['speech', 'caption'].includes(panel.voice), `${where} has an unknown voice`);
    assert.ok(fs.existsSync(path.join(PUBLIC, panel.image)), `${where} picture not found: ${panel.image}`);
  }));
});
