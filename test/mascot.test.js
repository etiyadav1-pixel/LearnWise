'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PUBLIC = path.join(__dirname, '..', 'public');
const window = { LW: {} };
const source = fs.readFileSync(path.join(PUBLIC, 'mascot.js'), 'utf8');
const wanted = [];
vm.runInNewContext(source, { window, Image: class { set src(v) { wanted.push(v); } } });
window.LW.loadMascots();

test('all 12 mascot pictures exist', () => {
  assert.strictEqual(wanted.length, 12);
  wanted.forEach(file => assert.ok(fs.existsSync(path.join(PUBLIC, file)), `picture not found: ${file}`));
});

test('every pose the app asks for has a picture', () => {
  const app = fs.readFileSync(path.join(PUBLIC, 'app.js'), 'utf8');
  const poses = [...app.matchAll(/LW\.mascot\('(\w+)'\)/g)].map(m => m[1]);
  assert.ok(poses.length > 5);
  poses.concat('nervous', 'thinking', 'celebrating', 'happy', 'asleep', 'supportive', 'blushing', 'trophy', 'determined')
    .forEach(pose => assert.ok(!window.LW.mascotSrc(pose).includes('undefined'), `unknown pose: ${pose}`));
});
