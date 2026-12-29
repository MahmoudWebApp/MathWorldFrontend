import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = locale => JSON.parse(readFileSync(new URL('../messages/' + locale + '.json', import.meta.url), 'utf8'));
const en = read('en');
const nl = read('nl');
let count = 0;
function compare(source, target, key) {
  if (typeof source === 'string') {
    assert.equal(typeof target, 'string', key);
    assert.ok(target.trim(), key);
    assert.doesNotMatch(target, /\p{Script=Arabic}/u, key);
    for (const pattern of [/\{[a-zA-Z_]\w*(?=[},])/g, /<\/?[a-z]+>/gi, /\$+/g]) {
      const tokens = value => (value.match(pattern) ?? []).sort();
      assert.deepEqual(tokens(target), tokens(source), key);
    }
    if (key.startsWith('privacy.sections.') && key.includes('.items.')) {
      assert.notEqual(source, target, key);
    }
    count++;
    return;
  }
  assert.equal(Array.isArray(target), Array.isArray(source), key);
  assert.deepEqual(Object.keys(target).sort(), Object.keys(source).sort(), key);
  for (const [part, value] of Object.entries(source)) {
    compare(value, target[part], key ? key + '.' + part : part);
  }
}
compare(en, nl, '');
assert.deepEqual(nl.hero.equations, en.hero.equations);
assert.match(nl.dashboard.user.hoursAgo, /^\{hours, plural, =1 \{[^{}]+\} other \{#[^{}]+\}\}$/);
console.log('Dutch catalog verified against English:', count, 'strings including array entries');
