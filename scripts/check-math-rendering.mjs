import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

// Run the same TypeScript parser used by both public and learner pages.
const source = fs.readFileSync('src/lib/mathSegments.ts', 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const moduleRef = { exports: {} };
new Function('module', 'exports', compiled)(moduleRef, moduleRef.exports);
const { parseMathSegments } = moduleRef.exports;
const slash = String.fromCharCode(92);

const examples = [
  { input: 'بسّط ' + slash + '(2^{3}' + slash + 'times2^2' + slash + ') على صورة قوة للعدد 2',
    type: 'inline', expression: '2^{3}' + slash + 'times2^2' },
  { input: 'بسّط ' + slash + slash + '(2^{3}' + slash + slash + 'times2^2' + slash + slash + ') على صورة قوة للعدد 2',
    type: 'inline', expression: '2^{3}' + slash + 'times2^2' },
  { input: 'نجمع الأسس: ' + slash + '[2^{3}' + slash + 'times2^2=2^5' + slash + '] إذن الناتج',
    type: 'block', expression: '2^{3}' + slash + 'times2^2=2^5' },
  { input: 'The answer is $2^5$, because $$2^3 ' + slash + 'times 2^2=2^5$$.',
    type: 'block', expression: '2^3 ' + slash + 'times 2^2=2^5' },
];
for (const { input, type, expression } of examples) {
  const segments = parseMathSegments(input);
  assert(segments.some(segment => segment.type === type && segment.value === expression),
    'Failed to parse expected ' + type + ' math');
  assert(!segments.some(segment => segment.type === 'text' &&
    segment.value.includes(slash + 'times')), 'Raw math TeX leaked into prose');
}
assert.deepEqual(parseMathSegments('No math here.'),
  [{ type: 'text', value: 'No math here.' }]);
console.log('PASS: Arabic, English, inline/block and double-escaped LaTeX.');

const { default: katex } = await import('katex');
for (const expression of ['a'+slash+'neq0','x'+slash+'leq2','x'+slash+'geq0','x'+slash+'approx1','x'+slash+'in A','x'+slash+'notin A',slash+'frac{1}{2}',slash+'sqrt{x}']) {
  const rendered = katex.renderToString(expression, { throwOnError: true });
  assert(rendered.includes('katex-html') && !rendered.includes('katex-error'), expression);
}
const katexCss = fs.readFileSync('node_modules/katex/dist/katex.min.css', 'utf8');
assert(katexCss.includes('KaTeX_Main'));
assert(fs.existsSync('node_modules/katex/dist/fonts/KaTeX_Main-Regular.woff2'));
console.log('PASS: common math symbols and installed KaTeX font asset.');


const determinant = String.raw`\det\begin{pmatrix}2&3\\
1&4\end{pmatrix}`;
const matrixSegments = parseMathSegments('نحسب المحدد:\n'+determinant+'\nإذن الناتج 5.');
assert(matrixSegments.some(s=>s.type==='block'&&s.value===determinant));
assert(!matrixSegments.some(s=>s.type==='text'&&s.value.includes('\\begin')));
assert(katex.renderToString(determinant,{throwOnError:true}).includes('katex-html'));
console.log('PASS: unwrapped matrix/determinant in Arabic solution.');


// Regression: student answer-history title must render the determinant
// using the same parser as the problem itself.
const historyMatrix = 'A = '+slash+'begin{pmatrix} 2 & 3 '+slash+slash+' 1 & 4 '+slash+'end{pmatrix}';
const historyTitle = 'أوجد محدد المصفوفة (Determinant) $'+historyMatrix+'$.';
const historyParts = parseMathSegments(historyTitle);
assert(historyParts.some(part=>part.type==='inline'&&part.value===historyMatrix));
assert(!historyParts.some(part=>part.type==='text'&&part.value.includes(slash+'begin')));
assert(katex.renderToString(historyMatrix,{throwOnError:true}).includes('katex-html'));
console.log('PASS: Arabic answer-history determinant title.');

// Dutch visuals are accepted only for an explicitly Dutch request; keep exact
// scope, problem and PNG validation for all three languages.
const visualSource = fs.readFileSync('src/components/math/problemVisual.ts', 'utf8');
const visualModule = { exports: {} };
new Function('module', 'exports', ts.transpileModule(visualSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText)(visualModule, visualModule.exports);
const { readProblemVisual } = visualModule.exports;
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4//8/AAX+Av4N70a4AAAAAElFTkSuQmCC';
for (const locale of ['ar', 'en', 'nl']) {
  const visual = { ProblemId: 1, Scope: 'question', Locale: locale, PngBase64: png, AltText: 'Fixture', Width: 1, Height: 1 };
  assert(readProblemVisual(visual, 1, 'question', locale));
  for (const other of ['ar', 'en', 'nl'].filter(value => value !== locale)) {
    assert.equal(readProblemVisual(visual, 1, 'question', other), null);
  }
  assert.equal(readProblemVisual(visual, 2, 'question', locale), null);
  assert.equal(readProblemVisual(visual, 1, 'solution', locale), null);
  assert.equal(readProblemVisual({ ...visual, Width: 2 }, 1, 'question', locale), null);
  assert.equal(readProblemVisual({ ...visual, PngBase64: 'data:image/svg+xml;base64,AAAA' }, 1, 'question', locale), null);
}
console.log('PASS: AR/EN/NL visual locale, problem, scope and PNG validation.');
