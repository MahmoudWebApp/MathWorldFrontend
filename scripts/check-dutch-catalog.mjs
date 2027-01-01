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

// Exercise the exact production gating implementation without a Next runtime.
const { default: ts } = await import('typescript');
const policySource = readFileSync(new URL('../src/i18n/localePolicy.ts', import.meta.url), 'utf8');
const policyJs = ts.transpileModule(policySource, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { isDutchQaEnabled, isDutchProductionEnabled } = await import('data:text/javascript;base64,' + Buffer.from(policyJs).toString('base64'));
assert.equal(isDutchQaEnabled('true', 'development', 'http://localhost:5000/api'), true);
assert.equal(isDutchQaEnabled('true', 'development', 'http://127.0.0.1:5000/api/'), true);
for (const url of [undefined, 'https://mathwordbackend.onrender.com/api', 'http://localhost.evil.invalid/api', 'http://localhost@evil.invalid/api', 'http://user@localhost/api', 'http://localhost/api?x=1', 'http://localhost/other', 'ftp://localhost/api']) {
  assert.equal(isDutchQaEnabled('true', 'development', url), false);
}
assert.equal(isDutchQaEnabled('true', 'production', 'http://localhost:5000/api'), false);
assert.equal(isDutchQaEnabled(undefined, 'development', 'http://localhost:5000/api'), false);
// NL-v056 production gate: default closed, opens only with the explicit flag.
assert.equal(isDutchProductionEnabled(undefined), false);
assert.equal(isDutchProductionEnabled('false'), false);
assert.equal(isDutchProductionEnabled(''), false);
assert.equal(isDutchProductionEnabled('true'), true);
assert.equal(isDutchQaEnabled('true', 'production', 'https://mathwordbackend.onrender.com/api'), false, 'QA gate must stay closed for production origins');
console.log('Dutch local QA gate verified');
console.log('Dutch production opt-in gate verified (default closed, NEXT_PUBLIC_LOCALE_NL_ENABLED=true opens it)');
