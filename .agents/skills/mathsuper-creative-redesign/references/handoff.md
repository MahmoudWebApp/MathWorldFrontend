# Design handoff — 2026-12-01

Owner delegated design decisions end-to-end. No intermediate approval questions; continue using documented visual QA and actual evidence. Final release is separate.

Status: initial redesign implemented in branch code, not visually accepted or released.
- D00: Web route inventory inspected from Git tree; full cross-platform screenshots, states and performance baselines still incomplete.
- D01/D04 first batch: choose architectural typography and computational form rather than an ornamented traditional template. Recompose public landing (hero, stages, references, statistics); real interactive Möbius surface generated from a parametric 3D projection, native keyboard rotation, finite Framer Motion interaction, scoped responsive CSS.
- Web PR #166, commits f1d8956c0ecc7ce22ac78951419d1f6d3d9e3534 and 2a24d993d6a79e7a5758c7f1e49ec71f2bc0c503; current follow-up adds synthetic local stats and captures Arabic/English × light/dark × 1440/390/320 screenshots in existing isolated browser CI. Tests are pending; no claim of rendered approval.
- Keep existing links, localization, SEO, API hooks, cache, real stats, auth and roles. No new dependencies, backend or DB work, no bank publish.
- Previous UI prototypes #165 web and #131 mobile are not completion. Protect Backend #252 and Flutter #134 fixes.
- Batch 2: commit 9a6e337bc835fe74e47e35ab6d994267d25b8709 rebuilds student dashboard progress into a measured circular plot, metric hierarchy and prominent next-step link; restructures quick links and recent activity; revises public navigation active state and rebuilds footer while retaining published links and contact data. Adds isolated 30% progress visual fixture and 1440/390/320 checks. No new dependencies. Existing dashboard query and entitlement guards retained.
- Previous landing commit 9f4a9766396fcee55375ea4e1a3c652de6ccb50e: frontend typecheck/build run 46615969484 and student stage typecheck 46615969533 succeeded; browser run 46615969639 was still in progress at last check. Latest batch is not yet verified by CI or screenshots.
- Next: verify latest CI and capture/inspect actual home and student atlas screenshots; refine, then continue remaining public screens, student workspace navigation and other student routes. Flutter native redesign still pending. Keep updating handoff.
- Flutter PR #135 currently documentation only. Do not claim mobile redesign is implemented.
- Canonical Arabic plan: https://docs.google.com/document/d/11lgxBkxPoPqEJPGNb1L8Veb0mMn1co1zhhaaYae9YXg/edit

## Per-batch log template
- Date / phase / task:
- Status: not started | in progress | code implemented | tested | visually approved | released
- Scope and owner decisions:
- Before/after evidence and real measurements:
- Files / commit / PR:
- Tests actually executed and results:
- Blockers and unavailable verification:
- Next exact task:
- Release authorization: not granted for redesign
