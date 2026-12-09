'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

const base = 'b855c41';
const labelsRevision = 'fd98639';

function wheelRules(source) {
  const start = source.indexOf('function prizeText(');
  const end = source.indexOf('function orientWheelLabels(');
  assert(start >= 0 && end > start, 'Wheel drawing boundaries');
  return source.slice(0, start) + source.slice(end);
}

function assertProtectedFile(root, name) {
  const read = revision => execFileSync('git', ['show', revision + ':' + name], {cwd: root});
  const original = read(base);
  const actual = fs.readFileSync(path.join(root, name));
  if (name === 'wheel.js') {
    assert.equal(wheelRules(actual.toString()), wheelRules(original.toString()), 'Wheel rules, wallet and callbacks');
    assert.deepEqual(actual, read(labelsRevision), 'Wheel drawing and all other bytes');
  } else if (name === 'localization.js') {
    const expected = original.toString().replace('"REKLAM İZLE": "ஒரு விளம்பரத்தைப் பார்க்கவும்"', '"REKLAM İZLE": "விளம்பரம் பார்"');
    assert.notEqual(expected, original.toString(), 'Tamil source label exists');
    assert.deepEqual(actual, Buffer.from(expected), 'Every locale byte including the compact Tamil label');
  } else {
    assert.deepEqual(actual, original, name);
  }
}

module.exports = {assertProtectedFile};
