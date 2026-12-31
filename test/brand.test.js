'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const config = require('../public/config.js');
const content = require('../public/content.js');
const rules = require('../public/game-rules.js');

const PUBLIC = path.join(__dirname, '..', 'public');
const read = file => fs.readFileSync(path.join(PUBLIC, file), 'utf8');

test('index.html and the manifest use the name and tagline from the config', () => {
  const html = read('index.html'), manifest = JSON.parse(read('site.webmanifest'));
  assert.ok(html.includes(`<title>${config.brand}</title>`));
  assert.ok(html.includes(`property="og:title" content="${config.brand}"`));
  assert.ok(html.includes(`property="og:description" content="${config.tagline}"`));
  assert.strictEqual(manifest.name, config.brand);
  assert.strictEqual(manifest.description, config.tagline);
  manifest.icons.forEach(icon => assert.ok(fs.existsSync(path.join(PUBLIC, icon.src)), icon.src));
});

test('the old name is not shown anywhere', () => {
  fs.readdirSync(PUBLIC).filter(f => /\.(js|html|css|webmanifest)$/.test(f)).forEach(file => {
    assert.ok(!/LearnWise/.test(read(file)), `old name in ${file}`);
  });
});

test('metric health', () => {
  const state = (metric, value) => rules.health(metric, value).state;
  assert.deepStrictEqual([0.4, 0.5, 1].map(v => state('CTR', v)), ['fix', 'watch', 'healthy']);
  assert.deepStrictEqual([1.9, 2, 5].map(v => state('CVR', v)), ['fix', 'watch', 'healthy']);
  assert.deepStrictEqual([3, 4, 4.1].map(v => state('Frequency', v)), ['healthy', 'watch', 'fix']);
});

test('every coloured reading is a number from its own question', () => {
  let seen = 0;
  content.levels.forEach(level => level.questions.forEach(q => Object.entries(q.explain.health || {}).forEach(([metric, value]) => {
    seen += 1;
    const words = JSON.stringify([q.question, q.explain.working, q.explain.visual]);
    assert.ok(words.includes(value + config.health[metric].unit), `${q.id}: ${metric} ${value}`);
  })));
  assert.ok(seen >= 20);
});
