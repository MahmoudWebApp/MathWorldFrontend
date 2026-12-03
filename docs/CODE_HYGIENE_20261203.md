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
