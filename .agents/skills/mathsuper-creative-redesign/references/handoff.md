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

## Batch 3 — 2026-12-01 / D05 responsive action architecture
- Verified previous HEAD 862ac8b0215572c83709ea8d8fd1dd716b8cc127: CI typecheck/build 46616800284, student stage 46616800479, local fixture browser 46616800244 all succeeded.
- Downloaded actual browser artifact 15469863484; visually inspected architecture-ar-light-1440.png, learning-atlas-ar-light-1440.png, learning-atlas-en-dark-320.png. Landing and atlas render; the narrow English dashboard had action labels overlapping compressed copy. Sidebar, challenge/exam cards and achievement panel still retain old styling. This is partial visual QA only, not acceptance.
- Implemented responsive architectural action rows for challenge and exam, stacked below 640px with 44px CTA height, logical arrow and visible focus; existing entitlement checks and destinations unchanged. Commit 122880871b267bf4cee32b38b7b355f68335674b, PR #166.
- Added local fixture regression for action bounds, nonintersection, text overflow and minimum touch target in commit 99ae3b6a0fe271a0d90197e0f837a6105c379d95. New CI and screenshots pending; do not mark as tested until verified.
- Next: verify current HEAD CI and inspect updated 320px screenshots before continuing student navigation, shared UI and remaining pages. Keep all design decisions delegated; no DB, bank, merge or deployment.

## Batch 4 — 2026-12-01 / D02-D05 student navigation
- Batch 3 HEAD 02cb91226310344835d1170b75bbae3e1f6dd3e7: build/typecheck 46618778201, student stage 46618778160, local browser 46618777976 all successful. Artifact 15472995533 report.json errors=[]; visually inspected learning-atlas-en-dark-320.png, challenge and exam labels now stack without overlap. Badge fixture shows error state; no claim of real badge failure or complete visual acceptance.
- Rebuilt shared student navigation into three numbered architectural sections (learning paths, achievement/assessment, account), preserving the same 12 destinations, order, locked Premium dialogs, accessible names and current-page state. Logical start-edge active rule, focus outlines, reduced-motion-aware icon transitions. Shared desktop and mobile component. Commit 7a1ecafe4d40965f143577256c86a0ac168bdd3d.
- Student shell sidebar: original SVG geometric index emblem (decorative, not a replacement logo), brand rule, collapse control, loading/error states and exit links styled in same language. Existing session, onboarding, entitlement, API and logout code preserved. Commit 7643f1f62df2f590359420a2049232a77196cfaa.
- Added local browser tests for three sections, 12 controls, current page, collapse/expand, mobile menu open/close, plus navigation screenshots in 110af7523433fd71fac474fc17993fb5041d1488. New CI pending; do not claim passed or visually accepted until verified.
- Next: verify current HEAD CI and inspect navigation images; then tackle student achievements panel and category/solve layouts, continue shared design system and Flutter. No production merge/deployment, Aiven access or bank changes.
