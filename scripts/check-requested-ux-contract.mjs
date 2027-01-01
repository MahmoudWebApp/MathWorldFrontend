#!/usr/bin/env node
/**
 * Lightweight source contract checks for the requested MathWorld learner UX.
 *
 * These catch accidental layout/route regressions in CI without hitting the
 * production API. They do NOT replace rendering checks or logged-in UAT.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { createElement, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const read = (name) => readFileSync(name, 'utf8');
const card = read('src/components/problems/ProblemCard.tsx');
const categories = read('src/app/[locale]/(dashboard)/dashboard/categories/page.tsx');
const challenge = read('src/app/[locale]/(dashboard)/dashboard/daily-challenge/page.tsx');

// Render the real routing page with mocked query results; no live API requests.
const compiledCategories = ts.transpileModule(categories, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
}).outputText;
const requireLocal = createRequire(import.meta.url);
const stubComponent = name => ({ children, trackId }) => createElement('div', { 'data-stub': name, 'data-track-id': trackId }, children);
const textExports = {};
const compiledText = ts.transpileModule(read('src/i18n/text.ts'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
}).outputText;
runInNewContext(compiledText, { exports: textExports, require: requireLocal });

function renderCategories({ stage = { data: { StageId: 3 } }, selection = { currentData: { Enabled: true, StageId: 3, TrackId: 11 } }, catalog = {}, locale = 'ar' } = {}) {
  const calls = {};
  const refetch = () => Promise.resolve();
  const query = value => ({ isLoading: false, isFetching: false, isError: false, refetch, data: value.currentData, ...value });
  const modules = {
    'react': { useState },
    'react/jsx-runtime': requireLocal('react/jsx-runtime'),
    'next-intl': { useLocale: () => locale },
    '@/i18n/text': textExports,
    '@/components/curriculum/TopicAtlas.module.css': {},
    '@/store/api/stagesApi': {
      useGetTrackSelectionQuery: () => query(selection),
      useGetPublishedTracksQuery: (id, options) => { calls.catalog = { id, skip: options.skip }; return query(catalog); },
    },
    '@/store/api/usersApi': {
      useGetLearningStageQuery: () => query(stage),
      useGetLearningJourneyQuery: (id, options) => { calls.journey = options.skip; return query({}); },
      useResetPracticeMutation: () => [() => { throw new Error('Unexpected reset'); }, {}],
    },
    '@/store/api/categoriesApi': {
      useGetStageCategoryAccessQuery: (id, options) => { calls.access = options.skip; return query({ isLoading: !options.skip }); },
      useGetStudentSubscriptionQuery: (id, options) => { calls.plan = options.skip; return query({ isLoading: !options.skip }); },
    },
    '@/lib/stageVisuals': { getStageAccent: () => '#123456' },
  };
  const exports = {};
  const mockRequire = name => modules[name] ?? new Proxy({}, { get: (_, prop) => prop === '__esModule' ? true : stubComponent(String(prop)) });
  runInNewContext(compiledCategories, { exports, require: mockRequire });
  return { html: renderToStaticMarkup(createElement(exports.default)), calls };
}
const assertTrack = (result, id) => {
  assert.match(result.html, new RegExp(`data-stub="StudentTrackWorkspace" data-track-id="${id}"`));
  assert.equal(result.calls.catalog.skip, true, 'A verified selected track must not require the full stage catalog');
  assert.ok(result.calls.journey && result.calls.access && result.calls.plan, 'Legacy requests stay skipped');
};
// A canceled or stale-error catalog must never block a confirmed track.
assertTrack(renderCategories({ catalog: { isError: true, error: { status: 'FETCH_ERROR', error: 'AbortError' } } }), 11);
assertTrack(renderCategories({ selection: { currentData: { Enabled: true, StageId: 3, TrackId: 12 } }, locale: 'en' }), 12);
assertTrack(renderCategories({ stage: { data: { StageId: 4 } }, selection: { currentData: { Enabled: true, StageId: 4, TrackId: 20 } } }), 20);
for (const pending of [
  { stage: { data: { StageId: 3 }, isFetching: true } },
  { selection: { currentData: { Enabled: true, StageId: 3, TrackId: 10 }, isFetching: true } },
]) {
  const result = renderCategories(pending);
  assert.match(result.html, /data-stub="StudentCategoryLoading"/);
  assert.equal(result.calls.catalog.skip, true);
  assert.doesNotMatch(result.html, /StudentTrackWorkspace/);
}
const availableCatalog = { currentData: { Enabled: true, Items: [{ Id: 11 }] } };
for (const selection of [
  { currentData: { Enabled: true, StageId: 3, TrackId: null } },
  { currentData: { Enabled: true, StageId: 2, TrackId: 7 } },
  { currentData: { Enabled: false, StageId: 3, TrackId: 11 } },
]) {
  const result = renderCategories({ selection, catalog: availableCatalog });
  assert.equal(result.calls.catalog.skip, false);
  assert.match(result.html, /اختر صفك أو مساقك/);
  assert.doesNotMatch(result.html, /StudentTrackWorkspace/);
}
const noSelection = { currentData: { Enabled: true, StageId: 3, TrackId: null } };
const fetchingCatalog = renderCategories({ selection: noSelection, catalog: { isFetching: true } });
assert.match(fetchingCatalog.html, /StudentCategoryLoading/);
const failedCatalog = renderCategories({ selection: noSelection, catalog: { isError: true, error: { status: 503 } }, locale: 'en' });
assert.match(failedCatalog.html, /Could not load tracks. Retry/);
assert.equal(failedCatalog.calls.access, true, 'An actual failure must not unlock legacy topics');
const staleLegacy = renderCategories({ selection: noSelection, catalog: { currentData: { Enabled: false, Items: [] }, isError: true, error: { status: 503 } } });
assert.match(staleLegacy.html, /تعذّر تحميل المسارات/);
assert.equal(staleLegacy.calls.access, true, 'A stale disabled catalog cannot authorize legacy requests after a failure');
const failedSelection = renderCategories({ selection: { isError: true, currentData: { Enabled: true, StageId: 3, TrackId: 10 } }, catalog: availableCatalog });
assert.match(failedSelection.html, /إعادة المحاولة/);
assert.doesNotMatch(failedSelection.html, /StudentTrackWorkspace/);
for (const catalog of [
  { currentData: { Enabled: false, Items: [] } },
  { currentData: { Enabled: true, Items: [] } },
  { isError: true, error: { status: 404 } },
]) {
  const result = renderCategories({ selection: noSelection, catalog });
  assert.match(result.html, /data-legacy-topic-atlas/);
  assert.equal(result.calls.access, false, 'Explicit legacy fallback must remain available');
}
const failedStage = renderCategories({ stage: { data: { StageId: 3 }, isError: true } });
assert.match(failedStage.html, /تعذّر تحميل المرحلة/);
assert.equal(failedStage.calls.catalog.skip, true);
console.log('PASS: confirmed grade routing, stage/track transitions, required-request errors and legacy fallback (16 mocked render scenarios).');

// Exercise the real stage-save handler and render transitions with controlled
// hooks. A successful mutation can invalidate queries before navigation unloads.
const compiledStage = ts.transpileModule(read('src/app/[locale]/(dashboard)/learning-stage/page.tsx'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
}).outputText;
function stageHarness(locale, legacy = false) {
  const values = [];
  let cursor = 0;
  let catalog = { currentData: { Enabled: !legacy, Items: legacy ? [] : [{ Id: 20, Code: 'university-level-1', NameAr: 'المستوى الأول', NameEn: 'Level one' }] } };
  let stageError = false;
  let resolveSave, rejectSave;
  const calls = [];
  const navigations = [];
  const mutation = body => {
    calls.push(body);
    return { unwrap: () => new Promise((resolve, reject) => { resolveSave = resolve; rejectSave = reject; }) };
  };
  const modules = {
    react: {
      useState: initial => { const i = cursor++; if (!(i in values)) values[i] = initial; return [values[i], next => { values[i] = next; }]; },
      useRef: initial => { const i = cursor++; if (!(i in values)) values[i] = { current: initial }; return values[i]; },
    },
    'react/jsx-runtime': requireLocal('react/jsx-runtime'),
    'next-intl': { useLocale: () => locale },
    '@/lib/stageVisuals': { getStageAccent: () => '#123456' },
    '@/lib/authSession': { getApiErrorMessage: (_reason, fallback) => fallback },
    '@/store/api/stagesApi': {
      useGetStagesQuery: () => ({ data: [{ Id: 4, NameAr: 'الجامعية', NameEn: 'University' }], isError: stageError }),
      useGetPublishedTracksQuery: () => catalog,
      useGetTrackSelectionQuery: () => ({ data: { TrackId: 20 } }),
      useSelectTrackMutation: () => [mutation, {}],
    },
    '@/store/api/usersApi': {
      useGetLearningStageQuery: () => ({ data: { StageId: 4, HasSelectedStage: true } }),
      useGetStudentOnboardingQuery: () => ({ data: { TrackRequired: !legacy } }),
      useSetLearningStageMutation: () => [mutation, {}],
    },
  };
  const exports = {};
  runInNewContext(compiledStage, {
    exports, require: name => modules[name] ?? new Proxy({}, { get: (_, prop) => stubComponent(String(prop)) }),
    window: { location: { assign: path => navigations.push(path) } },
  });
  const render = () => { cursor = 0; return exports.default(); };
  function findSave(node) {
    if (!node || typeof node !== 'object') return undefined;
    if (node.props?.['data-stage-save']) return node;
    for (const child of [node.props?.children ?? []].flat(Infinity)) {
      const match = findSave(child); if (match) return match;
    }
  }
  return {
    html: () => renderToStaticMarkup(render()),
    save: () => findSave(render()).props.onClick,
    failCatalog: () => { catalog = { ...catalog, isError: true, error: { status: 'FETCH_ERROR' } }; },
    failStages: () => { stageError = true; },
    resolve: () => resolveSave({ StageId: 4, TrackId: 20 }),
    reject: () => rejectSave(new Error('save failed')),
    calls, navigations,
  };
}
for (const locale of ['ar', 'en']) {
  for (const legacy of [false, true]) {
    const h = stageHarness(locale, legacy);
    const save = h.save();
    const pending = save();
    assert.match(h.html(), /role="status"/);
    await save(); // A second click before the next render must not duplicate the PUT.
    assert.equal(h.calls.length, 1);
    assert.equal(h.calls[0][legacy ? 'StageId' : 'TrackId'], legacy ? 4 : 20);
    h.resolve();
    await pending;
    h.failCatalog(); h.failStages();
    assert.deepEqual(h.navigations, ['/' + locale + '/dashboard']);
    assert.match(h.html(), /role="status"/);
    assert.doesNotMatch(h.html(), /role="alert"/);
  }
  const rejected = stageHarness(locale);
  const pending = rejected.save()();
  rejected.reject();
  await pending;
  assert.match(rejected.html(), /role="alert"/);
  const retry = rejected.save()();
  rejected.resolve();
  await retry;
  assert.equal(rejected.calls.length, 2);
  assert.equal(rejected.navigations.length, 1);
  const failedCatalog = stageHarness(locale);
  failedCatalog.failCatalog();
  assert.match(failedCatalog.html(), /role="alert"/);
  await failedCatalog.save()();
  assert.equal(failedCatalog.calls.length, 0);
}
console.log('PASS: stage/track save transition, duplicate prevention, retry and genuine catalog errors (8 mocked interaction scenarios).');

assert.match(read('src/app/[locale]/daily-challenge/page.tsx'), /\/dashboard\/daily-challenge/, 'Legacy challenge must redirect into student dashboard');
const solver = read('src/app/[locale]/problems/[id]/ProblemDetailClient.tsx');
assert.match(read('src/app/[locale]/problems/[id]/page.tsx'), /\/dashboard\/problems\//, 'Legacy student details must redirect to canonical workspace');
const admin = read('src/app/[locale]/(dashboard)/admin/page.tsx');
const nav = read('src/components/dashboard/StudentWorkspaceNavigation.tsx');
const auth = read('src/components/providers/AuthProvider.tsx');
const categoryApi = read('src/store/api/categoriesApi.ts');
const stageApi = read('src/store/api/stagesApi.ts');
const problemList = read('src/app/[locale]/problems/ProblemsPageClient.tsx');

assert.match(card, /flex min-w-0 flex-1 items-start/, 'Question titles must wrap in a flexible content column');
assert.match(card, /flex flex-col gap-2 sm:flex-row sm:items-center/, 'Compact cards use a stacked mobile layout and inline desktop actions');
assert.match(card, /border-t[\s\S]*?sm:border-t-0 sm:border-s/, 'Actions retain a separator on both viewport sizes');
assert.match(card, /<\/Link>[\s\S]*?onClick=\{onReset\}/, 'Restart is a separate button, never nested in the problem link');
const solvedPage=read('src/components/dashboard/SolvedProblemsPage.tsx');
assert.match(solvedPage,/await confirm\.ask\(/,'Solved resets require explicit confirmation');
assert.match(solvedPage,/await selection\.refetch\(\)\.unwrap\(\)/,'Verify current grade before resetting');
assert.match(solvedPage,/SolvedOnly:true,ProblemId:problemId/,'Reset only solved items with optional question ID');
assert.match(card, /<Star\b/, 'Problem points star missing');
assert.match(card, /<DirectionalArrow direction="forward"/, 'Problem open action missing');
assert.match(card, /problem\.IsSolved\s*\?\s*\(/, 'Solved status must use server-owned progress');

const categoryCard = categories.slice(categories.indexOf('const card = ('));
assert.match(categoryCard,/grid-cols-2[^\n]*[\s\S]*?\{skillsButton\}/,'Practice and skills share the card action grid');
const trackTopics=read('src/components/curriculum/TrackViews.tsx');
assert.match(trackTopics,/studentTopicActions/);
assert.match(trackTopics,/data-topic-skills/);
assert.match(categoryCard, /'تدرّب'/, 'Category card must show Practice');
assert.match(categoryCard, /'إعادة التدريب'/, 'Category card must show Restart practice');
assert.ok(categoryCard.indexOf("'تدرّب'") < categoryCard.indexOf("'إعادة التدريب'"), 'Both actions belong in one category card');
assert.match(categoryCard, /disabled=\{resetting \|\| !canRestart\(category.Id\)\}/, 'Restart must be disabled until topic completion');
assert.match(categories, /p\?\.TotalProblems===total&&p\.SolvedProblems===total/, 'Require completion of every problem, not just an attempt');
assert.match(categories, /<Dialog open=\{!!target\}/, 'Restart must require confirmation');
assert.match(categories, /scope: 'stage' \| 'category'/,
  'Stage and category resets must use a scope-aware confirmation.');
assert.match(categories, /target\?\.scope === 'category'/,
  'Confirmation must explain category versus full-stage reset.');
assert.match(categories, /'المفضلة والنقاط الدائمة والشهادات بتضل محفوظة، والتصفير ما فيك تتراجع عنه.'/,
  'Learner must know favorites are preserved and reset is irreversible.');
assert.match(categories, /onClick=\{\(\) => setTarget\(null\)\}/,
  'Reset dialog must have a working Cancel action.');
assert.match(categories, /onClick=\{\(\) => void confirmReset\(\)\}/,
  'Reset dialog must have explicit Confirm action.');
const resetHandler = categories.slice(categories.indexOf('async function confirmReset()'), categories.indexOf('  return (', categories.indexOf('async function confirmReset()')));
assert.match(resetHandler, /await resetPractice\(/,
  'Only an explicit confirmation handler may submit reset to API.');
assert.equal((categories.match(/await resetPractice\(/g) ?? []).length, 1,
  'There must be exactly one practice-reset API call and no direct card action.');

const overlay=read('src/components/premium/LockedCategoryOverlay.tsx');
assert.match(categories, /<LockedCategoryOverlay name=\{name\}/, 'Locked categories must stay gated');
assert.match(overlay, /<LockedPremiumDialog topicName=\{name\}>/, 'Upgrade dialog remains available');
assert.match(overlay, /absolute inset-0/, 'Locked cards must display full-card overlay');
assert.match(categories, /<CategorySkillsPopover stageId=\{stageId\}/, 'Learner topics show API-owned category skill descriptions.');
assert.match(categories, /const skillsButton = \([\s\S]*?<CategorySkillsPopover stageId=\{stageId\} category=\{category\} trigger=/, 'Skills have a separate anchored trigger.');
assert.match(categories, /<div inert[\s\S]*?\{skillsButton\}[\s\S]*?<LockedCategoryOverlay/, 'Locked card content is inert below the overlay');
const publicCategories = read('src/app/[locale]/stages/[stageId]/StageCategoriesClient.tsx');
assert.match(publicCategories, /<CategorySkillsPopover stageId=\{stageId\}/,
  'Public topic cards must expose the same per-category skills popup.');
assert.match(publicCategories, /color: stageAccent/, 'Public question counts use their stage color.');

assert.match(challenge, /useGetStudentSubscriptionQuery/, 'Challenge must check Premium membership');
assert.match(challenge, /data\.Problems\.map/, 'Show a progress marker for each challenge question');
assert.match(challenge, /findIndex\(problem => !problem\.IsAnswered\)/, 'Challenge must resume first unanswered question');
assert.match(challenge, /'دفتر الأخطاء'/, 'Challenge must guide students to their error notebook');
assert.match(solver, /pauseChallengeAdvance/, 'Student must be able to pause auto-advance to read the solution');
assert.match(solver, /nextChallengeUrl/, 'Guided solver must support the next question');
assert.doesNotMatch(solver, /currentAttemptCount|problem\.totalAttempts|<History\b/,
  'Student solver must not render historical attempt counts or timelines');
assert.doesNotMatch(solver, /problem\.bestTime|problem\.averageTime/,
  'Student solver must not render legacy attempt-history timing dashboard');
assert.match(nav, /href: '\/dashboard\/daily-challenge'.*premium: true/, 'Challenge must remain Premium gated');

const shortcuts = admin.match(/\{ href: '\/admin\/(users|stages|engagement\/students)'/g) ?? [];
assert.equal(shortcuts.length, 3, 'Admin dashboard must have exactly three requested management shortcuts');

assert.match(auth, /PROFILE_REVALIDATE_MS = 45_000/, 'Global account refresh must be throttled');
assert.match(auth, /inFlightToken\.current === token/, 'Overlapping account refresh calls must be deduplicated');
assert.match(categoryApi, /keepUnusedDataFor: 180/, 'Category cache must be reused across navigation');
assert.match(stageApi, /keepUnusedDataFor: 180/, 'Stage cache must be reused across navigation');
assert.match(problemList, /useGetCategoriesQuery\(locale, \{ refetchOnMountOrArgChange: 120 \}\)/,
  'Problem browsing must not re-request categories on each mount');
assert.match(problemList, /useGetStagesQuery\(locale, \{ refetchOnMountOrArgChange: 120 \}\)/,
  'Problem browsing must not re-request stages on each mount');

// Global loading/auth + report export behavior regression contracts.
const brandedLoader = read('src/components/ui/MathWorldLoading.tsx');
const routeLoader = read('src/app/[locale]/loading.tsx');
const sessionGate = read('src/components/providers/AuthHydrationGate.tsx');
const providers = read('src/components/providers/Providers.tsx');
const authState = read('src/store/slices/authSlice.ts');
const reportPage = read('src/app/[locale]/(dashboard)/dashboard/analytics/page.tsx');
const homePage = read('src/app/[locale]/(dashboard)/dashboard/page.tsx');
const studentShell = read('src/components/dashboard/StudentWorkspaceShell.tsx');
assert.match(brandedLoader, /<svg data-geometric-loader/, 'Loading uses the owner-approved geometric glyph.');
assert.doesNotMatch(brandedLoader, /<BrandMark|<img\b|brand-wordmark/, 'Loading must not display a brand logo or wordmark.');
assert.match(brandedLoader, /className="mw-loader-orbit"/, 'Loader uses the shared geometric animation.');
assert.match(read('src/style/components.css'), /@media \(prefers-reduced-motion:reduce\)\s*\{\s*\.mw-loader-orbit[^}]*animation:none/, 'Loader must honor reduced motion.');
assert.match(routeLoader, /<MathWorldLoading skeleton/, 'Route loading must reuse the same branded skeleton.');
assert.match(providers, /<AuthHydrationGate>\{children\}<\/AuthHydrationGate>/,
  'Account pages must wait for verified authentication.');
assert.match(sessionGate, /\/dashboard/);
assert.match(sessionGate, /\/admin/);
assert.match(sessionGate, /\/journey/);
assert.match(authState, /sessionUnavailable/, 'Network outage must not be treated as logout.');
assert.match(auth, /sessionConnectionFailed\(\)/,
  'A profile API failure must not trigger fake sign-in.');
assert.match(studentShell, /membershipError \|\| !subscription/,
  'Unknown subscription access cannot be silently treated as Free.');
assert.match(homePage, /progressError \|\| !journey \|\| planError \|\| !subscription/,
  'Home must not display invented zero progress or Free access on failed APIs.');
assert.match(reportPage, /const language = ar \? \'ar\' : \'en\'/,
  'Choosing an export language must not change the current page language.');
assert.doesNotMatch(reportPage, /setReportLanguage|flushSync/,
  'Export language must not mutate the screen locale.');
assert.match(reportPage, /if \(action === 'print'\) await printPdfBlob\(blob\)/,
  'Printing must use the selected-language PDF without switching screen language.');
assert.match(reportPage, /setPreparingExport\(true\)/,
  'The export flow must enter a busy state while the file is being prepared.');
assert.doesNotMatch(reportPage, /downloadExcelCsv|CSV بيانات خام/,
  'Only the requested Excel, PDF and Print actions may be visible.');
assert.match(reportPage, /fileProgress\.modal/,
  'Export progress must use the shared file preparation dialog.');
assert.doesNotMatch(reportPage, /<table|data-report-view/, 'Student journey must not render redundant tables or tabs.');
assert.match(reportPage, /useGetLearningJourneyQuery\(actor\?\.CurrentStageId\?\?undefined,\{skip:!free/, 'Only basic Free journey may request the legacy progress endpoint.');
assert.match(read('src/app/[locale]/journey/page.tsx'), /\/dashboard\/analytics/, 'Legacy journey must redirect to the unified workspace.');
assert.match(reportPage, /<DialogTrigger asChild>/, 'Export choices belong inside a dialog.');
assert.match(brandedLoader, /if\(inline\)return[^\n]*<GeometricLoader size=\{24\}/,
  'Inline progress must use the same compact geometric loader.');
const navbar = read('src/components/layout/Navbar.tsx');
assert.match(navbar, /!mounted \|\| isLoading \|\| sessionUnavailable/,
  'Navbar must not display temporary Sign in during session verification or API outage.');
assert.match(navbar, /planError \|\| !subscription/,
  'Mobile navigation must not infer Free permissions when subscription API fails.');
assert.match(navbar, /<MathWorldLoading compact \/>/,
  'Mobile navigation should reuse the approved MathWorld loader.');
console.log('PASS: branded sitewide loaders, authenticated API state, no fake fallbacks, bilingual export dialog.');

console.log('PASS: MathWorld learner/admin UX and sitewide public-catalog request-efficiency contracts');

const scopedGrades=read('src/app/[locale]/(dashboard)/admin/learning-tracks/page.tsx');
assert.doesNotMatch(scopedGrades,/useGetTrackInventoryQuery|useMapTrackMutation|toggle\('SkillIds'|toggle\('ProblemIds'/,'Grade editing must not expose manual skill or question mapping.');
assert.match(scopedGrades,/university-level-1','university-level-2/,'University admin catalog must only show the two levels.');
assert.match(scopedGrades, /<TooltipTrigger asChild><Link[^>]+aria-label=\{ar\?'عرض الفئات':'View categories'\}><Shapes[^>]+\/><\/Link><\/TooltipTrigger>/,'Grade category action is an icon-only accessible link with tooltip.');
assert.match(scopedGrades, /<Pencil className="h-4 w-4" aria-hidden="true"\/>/,'Grade edit action uses a labelled icon.');
assert.match(read('src/app/[locale]/(dashboard)/admin/stages/page.tsx'),/<TooltipTrigger asChild><Link[^>]+aria-label=\{ar\?"عرض الصفوف والمستويات":"View grades and levels"\}><Layers/,'Stage table uses an icon action with tooltip.');
assert.match(read('src/app/[locale]/(dashboard)/admin/categories/page.tsx'),/<TooltipTrigger asChild><Link[^>]+aria-label=\{locale==="ar"\?"عرض المسائل":"View problems"\}><BookOpenText/,'Category table uses an icon action with tooltip.');
assert.match(read('src/style/components.css'),/\.text-gradient-math, \.sr-title-accent, \.dark \.sr-title-accent\s*\{[\s\S]*?animation: mw-title-wave/,'Legacy headings must share the canonical animated gradient.');
const scopedTopics=read('src/app/[locale]/(dashboard)/admin/categories/page.tsx');
const editor=read('src/components/editorial/EditorialWorkspace.tsx');
const componentStyle=read('src/style/components.css');
assert.match(scopedGrades,/href=\{'\/admin\/categories\?stageId='\+stageFilter\+'&trackId='\+x.Track.Id\}/);
assert.match(scopedTopics,/track.currentData\?\.CategoryIds.includes\(cat.Id\)/);
assert.doesNotMatch(scopedTopics,/"اختيار الصف" : "Choose grade"/);
assert.doesNotMatch(componentStyle,/:where\(h1,h2,h3,h4,h5,h6\)/);
assert.match(editor,/<ProblemAuthoringGuide\/>/);
assert.match(editor,/<ProblemTitle text=\{showPair\(content.Title\)\}/);
// The new video step precedes the final preview; publication must still be restricted to preview.
assert.match(editor,/if\(busy\|\|!canSubmit\|\|step!==6/);
assert.match(editor,/step===5&&c\.YoutubeSolutionUrl/);
assert.match(editor,/step===6&&editable&&canSubmit/);
console.log('PASS: scoped admin content, explicit brand headings, original guide, gated editor and math titles.');

const skillsPopover=read('src/components/curriculum/CategorySkillsDialog.tsx');
assert.match(skillsPopover,/Popover\.Root modal=\{false\}/);
assert.match(skillsPopover,/Popover\.Trigger asChild/);
assert.match(skillsPopover,/Popover\.Content[^\n]*data-skills-popover[^\n]*rounded-none/);
assert.doesNotMatch(skillsPopover,/shadow-xl|rounded-2xl/);

// Cross-slice student progress must be refreshed only after successful writes.
const userApi=read('src/store/api/usersApi.ts');
const selectTrackBlock=stageApi.slice(stageApi.indexOf('selectTrack:builder.mutation'),stageApi.indexOf('getTrackContinue:builder.query'));
assert.match(selectTrackBlock,/await queryFulfilled;[\s\S]*?usersApi\.util\.invalidateTags\(\[[^\]]*'Favorite'[^\]]*'Solved'/);
const favoriteBlock=userApi.slice(userApi.indexOf('toggleFavorite: builder.mutation'),userApi.indexOf('checkFavorite: builder.query'));
assert.match(favoriteBlock,/await queryFulfilled;\s*dispatch\(stagesApi\.util\.invalidateTags\(\['TrackPracticeState'\]\)\)/);
assert.match(favoriteBlock,/invalidatesTags: \(_result, error, \{ ProblemId \}\) => error \? \[\] :/);
assert.match(favoriteBlock,/data\.IsFavorite!==body\.IsFavorite/,'A favorite response must confirm the requested state before success.');
console.log('PASS: successful grade and favorite writes refresh dependent student caches.');
 
// Student exam and learning certificate pages must request bounded server pages
// and use the current UI locale for a single certificate preview action.
const examPage=read('src/app/[locale]/(dashboard)/dashboard/exams/page.tsx');
const certPage=read('src/app/[locale]/(dashboard)/dashboard/certificates/page.tsx');
assert.match(userApi,/getCustomExamPage:[\s\S]*?params:\{page,pageSize:5\}/);
assert.match(userApi,/getCertificatePage:[\s\S]*?params:\{page,pageSize:5\}/);
assert.match(examPage,/HasUnfinished/);
assert.match(examPage,/<Pagination page=\{historyPage\} pageSize=\{5\}/);
assert.match(certPage,/<Pagination page=\{page\} pageSize=\{5\}/);
assert.match(certPage,/const lang=ar\?'ar':'en'/);
assert.doesNotMatch(certPage,/PDF العربية|PDF English|\(\['ar','en'\] as const\)/);
assert.match(certPage,/const scope=\x60\$\{owner\}:\$\{j\.StageId\}:\$\{j\.TrackId\?\?0\}\x60/);
assert.match(certPage,/CertificateWorkspace key=\{scope\} scope=\{scope\}/);
assert.match(certPage,/useGetCertificatePageQuery\(\{page,scope\}/);
assert.match(examPage,/ExamWorkspace key=\{scope\} scope=\{scope\}/);
assert.match(examPage,/useGetCustomExamPageQuery\(\{page:historyPage,scope\}/);
assert.match(certPage,/URL\.revokeObjectURL\(preview\.url\)/);
console.log('PASS: server-paged exams and certificates, account-keyed previews and current-locale export.');

/* Email-client icons are real PNGs, not just filenames with a PNG signature. */
function pngCrc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
for (const name of ['facebook','github','instagram','link','linkedin','tiktok','x','youtube']) {
  const png = readFileSync('public/email-social/'+name+'.png');
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a',name+' PNG signature');
  assert.equal(png.readUInt32BE(16),40);
  assert.equal(png.readUInt32BE(20),40);
  let offset=8, types=[], chunks=[];
  while(offset+12<=png.length){
    const len=png.readUInt32BE(offset),end=offset+12+len;
    assert.ok(end<=png.length,name+' truncated PNG chunk');
    const type=png.toString('ascii',offset+4,offset+8);
    assert.equal(pngCrc32(png.subarray(offset+4,end-4)),png.readUInt32BE(end-4),name+' PNG CRC '+type);
    types.push(type);
    if(type==='IDAT')chunks.push(png.subarray(offset+8,end-4));
    offset=end;
  }
  assert.equal(offset,png.length);
  assert.equal(types[0],'IHDR');
  assert.equal(types.at(-1),'IEND');
  assert.ok(types.includes('PLTE')&&types.includes('tRNS')&&chunks.length>0,name+' palette/transparency/image data');
  assert.equal(inflateSync(Buffer.concat(chunks)).length,40*(1+20),name+' decoded scanlines');
}
console.log('PASS: all eight email PNG icons decode with valid checksums and transparency.');
