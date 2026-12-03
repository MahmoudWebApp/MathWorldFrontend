# Code hygiene — 2026-12-03

## Immutable release baselines
- Web main: fac83c3fd6df7d26f64ece61d3e48891417e0c1d; Journey PR #174; production Vercel deployment dpl_aMFLryPRtEKiHgeinRi7L4rKy7aZ READY.
- Flutter main: a0430e321fbe303023211247db1922e493c3c1f5; Journey PR #141; 247/247 regression tests; signed MathSuper-1.4.1-build-969.apk (66,195,116 bytes), SHA-256 007cb3b1ffa1ad0b73762a1b43193bb21796fef22b01f68cf95d29bddb3be31b; Actions run 47079682494.

## Rules
Work from these new baselines, never the older design. No redesign, navigation, feature flags, entitlement, translations or API contracts changed in the hygiene-only batch. Preserve RTL/LTR, accessibility, reduced motion and screenshots. No backend, Aiven or content-bank writes. No merge or deploy of cleanup before regression and owner approval.

## C01
Flutter: remove exactly four analyzer-confirmed redundant cross_file imports; keep dependency and lockfile. Web: remove only two obsolete stationHex selector rules from the page-local analytics module after verifying the current page uses JourneyWorld and does not reference stationHex or dynamic studio access. Leave cascade overrides and all active styles intact until full visual comparisons. Do not equate repeated CSS with dead CSS.

## Next
Inventory source, entry points and dynamic references before deleting whole components or assets. Compare route/build/APK sizes and actual screenshot fixtures. Review 63 analyzer diagnostics from main as a separate task; not all are dead code. Separate any behavior-changing performance work from mechanical cleanup.

## C02 — retired analytics header styles
The current analytics page uses shared StudentGridHeader, not its old local hero. Remove ten obsolete top-level rules and three nested narrow-screen rules for heading, hero, heroCopy, eyebrow, grade and orbit. Current page uses no direct or bracket-style access to these classes. All active station, progress, reward, layout and reduced-motion rules remain untouched. Re-run responsive visual smoke; no design changes intended.

## C02b — competition cascade hygiene
Remove four declarations overridden unconditionally by later identical selectors (.expeditionScene .examPhases: padding-block/align-items; .expeditionScene .examPhase: transform/align-content). Preserve the effective cascade, scene artwork, responsive behavior and all state selectors. Shared module has four verified consumer pages (daily, exams, leaderboard, guided sessions); repository code search returned no matches and is not sufficient evidence for deleting whole shared selectors, so defer broader shared CSS deletion until full reference inventory. 

## Backend audit only
Baseline main c67272b6e52a673851c76efa6d47ce3b43df5129; complete tree has 238 C# files; target net10.0, nullable and implicit usings enabled. Existing Release build, policy smoke and config safety CI use a dummy database with startup migrations disabled. Inventory analyzers, unused private members and dependency references separately; never remove EF migrations, reflection/DI registrations, public DTOs/controllers, embedded bank resources or security/health paths based on a lexical reference count. No backend changes or deploys; any cleanup PR needs separately agreed scope and offline verification. Do not mix with bank work.

## C03 — source reference inventory
Existing Web tsconfig already enables noUnusedLocals/noUnusedParameters; do not duplicate or weaken them. Add a read-only TypeScript AST inventory using installed TypeScript, actual module resolution (including aliases), import/export/import-type/require/literal dynamic import references. Scan source plus scripts/tests/root JS/TS and report zero-static-inbound candidates under components/hooks/lib/utils/store, separately list nonliteral imports. Exclude framework entrypoints from candidates. This is not a complete reachability proof and cannot authorize automated deletion. CI logs provide the candidate list; verify each against dynamic usage and actual fixtures before removing it. No runtime or dependency changes.

Flutter main analyzer 63 diagnostics: 29 flow-control braces, 19 interpolation, 7 async BuildContext, 4 unnecessary imports (already removed), 1 SizedBox, 1 widget key, 2 relative lib imports. Avoid changing async lifecycle or widget identity as mechanical hygiene. All four C01 Flutter PR workflows passed. Backend main build/config safety run 46873266802 passed with 0 compiler warnings and 0 errors; do not infer unused public APIs from that result.

## C03b — first module removal candidates
CI run 47083791452 scanned 242 source modules and 13 additional scripts, found 15 zero-static-inbound candidates. trackProposalImport.ts is a confirmed false positive (literal fs.readFileSync and dynamic data URL import in check-track-proposal-import.mjs); retain it and improve the inventory for literal readFileSync paths. Preserve other admin/editorial/learning/UI candidates pending review. Remove two inspected legacy UI modules only: home/StatsSection.tsx (actual public home imports about/StatsSection, which stays) and dashboard/ProblemFilters.tsx (actual dashboard problem page delegates to ProblemsPageClient; no import in inventory). 335 source lines as counted by newline-split, no dependencies or API changes. Add string reference guard for these retired modules in the existing inventory step. New CI and visual smoke required before merge. No automatic deletion of other candidates.

## C03c — retired stage card and unreferenced UI wrappers
From the same actual CI inventory (47083791452), inspect StagePremiumCard, Select and Textarea. StagePremiumCard is an old alternative stage-card implementation; current public stages use PublicStageGrid. Select and Textarea are unused UI wrappers, not the native select/textarea elements or their active styles. No static inbound references; inspect all 15 matching test/script/current stage/navigation files for literal references. Remove these three files (240 newline-split lines), add literal path/name guards, retain Radix dependency and lockfile until dependency inventory. Retain all other candidates, including curriculum, admin/editorial, daily quota and notification modules until their feature status is independently established. Validate full build and responsive smoke; no deployed feature changes intended.

## C03d — audit false positive correction
Web stage CI 47084668533 passed typecheck but failed the added text guard because brand.ts mentioned StagePremiumCard in a historical comment. No executable reference was found in that file. Update the stale comment, preserve every brand value, and use the TypeScript AST to check actual identifiers and string literal paths instead of raw text. This keeps reference checks without treating comments as imports. Re-run CI before further deletion.

## C04a — cascading unused Input wrapper and dependency inventory
Corrected AST guard CI 47084907695 and full frontend build 47084907670 passed. New inventory after five removals identifies Input.tsx with no static inbound references; its former consumer ProblemFilters was removed. Remove only the unreferenced wrapper (native input elements, global styles, APIs and validation remain unchanged); guard explicit component paths, not the generic Input identifier. Extend the read-only inventory to count references to each direct runtime package across source, root config and scripts. Zero imports is not proof of a removable dependency; validate dynamic, CSS, framework, script and lockfile use before package changes. Retain all admin/editorial/curriculum/notifications candidates pending feature status. No dependency versions or lockfile changes in this batch.

## C04b — asset and locale inventory
Web public tree contains 75 assets / 3,210,728 bytes; seven groups have identical Git blob hashes. Keep all aliases pending checks of manifest, metadata, mail templates, external cached URLs and branding scripts. Flutter has seven assets / 763,887 bytes; both locale files have 188 keys. Web Arabic had 477 leaf keys and English 476; align missing problems.filters.allDifficulties using existing English search wording All Levels. No existing translations altered. Add read-only SHA-256 duplicate asset and locale key report to existing CI script; no asset deleted, no dependency changed, and no production write. Latest dependency report still awaits completed CI logs.
