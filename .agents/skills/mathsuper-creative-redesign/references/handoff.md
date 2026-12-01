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

## Batch 5 — 2026-12-01 / D01-D04 visual direction refinement
- Owner feedback: previous actual screenshots did not meet the intended creative identity. Explicitly requested real implementation rather than generated concepts; do not treat concept images as product screenshots or add hypothetical content/features.
- Batch 4 HEAD de36720418e8d4d05fbac294307d2a9ce78d60ee: frontend build 46620147355, student stage 46620147296, browser 46620147361 all succeeded. Navigation screenshots still require visual inspection.
- Replaced 64 surface strips and unoccluded contour overlays with 640 depth-sorted quadrilateral patches, approximated projected-normal shading, brand hues, construction ellipses and architectural guides; same keyboard rotation and no continuous animation or external asset. Commit bfd9fc298c753fc4fc3d8cf43a76ce73fa107290.
- Reworked hero into an integrated theme-aware spatial composition: subtle coordinate grid, larger typography, balanced asymmetric layout, sculpted CTA, no dark rectangular scene container. Reworked stage index into architectural arcade with stage-color portals and adaptive 4/2/1-column composition. All existing content, routes and data calls retained. Commit 6fcda4eb184fa0b8e7b1a25fee15c0c4d872955a.
- Public fixture checks now include 1440/1280/768/390/360/320 × AR/EN × light/dark, 640 finite mesh patches and actual keyboard rotation. Commit e598b8906d306acbce8c2e9794e7543927ac649f. New CI pending; no claim of successful visual output or measured performance yet. Increased SVG node count is a performance tradeoff to measure on low-end devices.
- Next: verify current HEAD, inspect real screenshots across modes and widths, check rotation performance, refine the integrated student atlas and shared components to match the improved direction. Do not spread an unverified visual direction across all screens. Continue Flutter native work after coherent design foundations. No production deployment/merge, DB access or bank changes.

## Batch 6 — 2026-12-01 / D05 integrated student atlas
- Batch 5 HEAD 3c507e24491322cac58f4cd8d8833093dfbd6119: build/typecheck 46625884405 and student stage 46625884319 succeeded; browser 46625884346 last observed in progress. Still need actual public screenshot inspection and low-end rotation performance evidence.
- Reorganized dashboard into one light/dark-aware architectural field with the existing actual progress circle, orbital construction lines, a mathematical arch illustration framing the next-step link and a full-width three-metric ribbon. Reused the real journey values and existing routes; no hypothetical progress, curriculum steps or API changes. Daily challenge remains red; gold progress turns green at completion, with theme-specific contrast. Commits 0310c3294330569343eba1250492a4a8e38792b1, 6ecb17871e63399e166061b60b4d15aaeb0cda9b, dbd6fb54ccac4b1dd1bb3b93e8bb5c2258885966, 2592efbe70d85c7b566361e05642499b8cea6585.
- Extended isolated student fixture matrix to AR/EN × light/dark × 1440/1280/768/390/360/320; assert 30% progress, 6 of 20 solved, 60 points, 8 attempted, exactly three metric cells and no cell overflow. Retain prior action overlap and navigation tests. Commit 0a1fb9237af4dde2a018a3be41e42e72b9012b8a. New CI not yet verified; expanded matrix increases test duration.
- Next: verify current CI and inspect real public/student screenshots before extending style to categories, problem-solving, reports and Flutter. No production merge/deployment, Aiven connection or bank modification. No generated concept images are deliverables.

## Batch 7 — 2026-12-01 / D05 topic atlas and practice workspace
- Previous HEAD 9743a8f572a74effbd39bf2c5bb58d02db5d215f: build/typecheck 46626430507 and student stage 46626430537 succeeded; browser 46626430491 still in progress at last check. Public batch 5 browser 46625884346 also still in progress. No new visual acceptance claimed.
- Refined StudentTrackWorkspace in TrackViews.tsx: architectural topic index, actual track completion summary, stage-accent geometry, numbered category grid, and dedicated practice heading/toolbar. Preserved original track selection, published data, access checks, locked overlay, reset confirmation, search, pagination, hide-solved and problem navigation. Commits e682edf2d15531366ac79f5e41aade90a3e1c089 and b40847a5d97df2162ffc3d260d904dadab8a557b.
- Added local fixture checks for rendered topic atlas, existing track completion (0 / 20), category overflow and practice workspace; retained existing functional scenarios. Commit f3bf6c0b8dca10ea1cb89721c6d51974be76427d. New CI pending.
- Scope limitation: current published-track path only; legacy category fallback, individual solve detail page, reports, admin and Flutter redesign remain open. Next verify pending browser runs and real rendered screenshots; then align legacy categories and tackle individual problem detail without changing solving logic. No production deployment/merge, Aiven connection or bank modification.

## Batch 8 — 2026-12-01 / D05 legacy topics and problem studio
- Batch 5 public browser 46625884346 succeeded, in addition to earlier build/typecheck. Batch 7 HEAD 7bb0c0bdb3d94ba1951460de530813e0f3cddd87 build/typecheck 46626845552 and student stage 46626845684 succeeded. Batch 6/7 browser runs 46626430491/46626845482 were still in progress at last verification. New public visuals not independently inspected yet.
- Reused TopicAtlas design for the legacy stage fallback, including numbered categories and responsive layout; retained existing access, overlay, reset eligibility and navigation behavior. Commit 3df3a4609fea1f6d0b1b9c4645018981cd7e9d40.
- Added ProblemStudio.module.css and learner-dashboard-only styling on shared problem detail: stage-accent question workspace, numbered answer options with responsive grid, preserved native radios and keyboard focus, answer state colors, submit strip and result dialog heading. Public/admin rendering and all API/authorization, hint, retry, export and navigation logic unchanged. Commits 800ad54ed5e16b6b83a2952bea0a1c6e0e8f0da9, 7d01f6d370557ff34d80a595fed670d016c3f46a, 91bfbc495e635a1eb22e5706d7bf2c84b13e8fde.
- Added historical solved fixture assertions for option count, no answer radio, correct state, no overflow, and 390px screenshot. Commit 57816d641ef7ba043b09faa9474448dcaebf4917. New CI pending; no claim of rendered acceptance.
- Next: verify current build and browser runs; inspect actual screenshots of public, student home, categories and solve studio; correct any regressions before redesigning remaining student views and Flutter. No production merge/deployment, Aiven connection or bank changes.

## Batch 9 — 2026-12-01 / D05 student practice collections
- Batches 6–8 all confirmed successful build, student stage typecheck and local fixture browser runs. Batch 8 HEAD 429d550f696ff351aeabda042506141ec8c21b46: 46627505722, 46627505601, 46627505647 succeeded. Batch 7 artifact 15479195015 report.json errors=[]; visually inspected AR light desktop public and student home plus EN dark 320px student. Integrated geometry and metrics render; achievement panel fixture shows an error state, so its successful populated state is not visually accepted. No full visual acceptance or low-end performance claim.
- Added shared PracticeCollection.module.css and PracticeCollectionHeader, applied to favorites, solved and error notebook; architectural headers, consistent rows, review metrics, empty states, theme-aware semantic colors, and responsive layout. Preserved original API calls, pagination, favorite mutation, reset confirmations and scope, and due-only filter. Commits 794dca67e6e8c016ce2bd141e79ced12367533c8, 455d15c4c0a5b698ebb5170f7193a47b71ef5da9, 84bd0525b6a26dc7ed3804e7add15f023c3b7410, c6c51e5f5f773e227a03d7d24b7d349dcd1b44c9, 2a50684e08e5ae92c5a461ce57f5220005f7b320, d52d7bb8c8ba3df5c8d59f9c9146e25063ae6bca.
- Added nonempty isolated favorite and error-notebook fixtures, favorite removal and due-review toggle assertions; retained solved single/bulk reset tests. Commit 17635bb7f6bfb36058ac2736a18506b59c7c3496. New CI not yet verified.
- Next: verify current build and browser tests and inspect populated practice collection screenshots; then redesign achievements, reports and other remaining pages. Native Flutter and admin redesign remain open. No production merge/deployment, Aiven connection or bank changes.

## Batch 10 — 2026-12-01 / D05 achievement gallery and analytics studio
- Batch 9 HEAD b0ee1c2557cab975235413a976069b02af1d4af2: build/typecheck 46629918703 and student stage 46629918695 succeeded; browser 46629918687 still in progress at last check.
- Rebuilt full and compact achievement gallery with geometric medal frames, gold earned treatment, locked/pending distinctions, container-width responsive columns and bounded accessible progress. Kept existing API, sorting, counts, milestone, and Premium dialog. Commits ec2e93e3b883224363ca01d78be892b5e47a9ce4 and fa65450a3ed28cda4cb762574c4cad5ca5d7c739.
- Reworked Premium analytics screen into a numbered five-metric strip, editorial letterhead, accuracy panel and consistent chart/table sheets. Preserved existing formulas, entitlement, data, filters, export and print flow. Commits 03b1828b7e15b7c57cb130f45a1f95c04f3f4f3e and b3ffda5cdc4d5a70fb7c54bba8922efe0dcd83ab.
- Filled the previously missing local achievements endpoint with explicitly synthetic earned/pending/Premium badge fixtures; added full gallery, overflow, capped accessible value, Free lock and metrics assertions. Existing analytics numerical and RTL tests retained. Commits 7f42ba6c03e46e6639fe828f46b51593588361ca and 2ff7d4781c5b69a9590f7ae1a0f5e78f8e1718b3. No new CI or visual acceptance claimed. Fixtures do not represent production badge data.
- Next: verify batches 9/10, inspect populated collections, badges and reports screenshots; then continue leaderboard, challenge/exams/settings, admin and actual native Flutter implementation. No production merge/deployment, Aiven connection or bank changes.
