# Roadmap — Mathematical Architecture v1.0

Canonical plan (Arabic): https://docs.google.com/document/d/11lgxBkxPoPqEJPGNb1L8Veb0mMn1co1zhhaaYae9YXg/edit

References: https://lusion.co/ | https://activetheory.net/ | https://bruno-simon.com/ | https://www.awwwards.com/shader/ | https://www.awwwards.com/sites/bauhaus-2-0 | https://www.awwwards.com/sites/studio-bauhaus | https://themeforest.net/ | https://tabnav.com/blog/best-website-design-examples | https://ciechanow.ski/ | https://linear.app/
Study architecture/creative portfolio templates (Bauhaus, Cassio, Monolit, Asli, Norio, Linefolio); verify exact demos and licenses. Extract principles, not copied templates or assets. Do not claim to have tested motion without doing so.

| ID | Deliverable | Acceptance gate |
|---|---|---|
| D00 | Inventory web public/student/admin/supervisor and Flutter routes, components, baseline screenshots, states, performance | Evidence matrix, actual screenshots; record unavailable cases |
| D01 | Study references; 3 genuinely distinct directions for public and student home, desktop/mobile | Select and document a genuinely distinct direction under delegated design authority; final owner review at completion |
| D02 | Complete tokens and component system, icons, layouts, interaction and loading states | Component specimens, RTL/LTR/light/dark, internal visual QA |
| D03 | Working prototypes of full public and student journeys | Real interaction, label sample data; local/branch review before production release |
| D04 | Web public, stages, marketing, policies, contact, pricing, authentication | Reviewed compositions and preserved routes/SEO/auth |
| D05 | Web student: home, grade/category, problems/solve, reports, favorites/solved/notebook, practice/challenge, exams, achievements, certificates, leaderboard, settings, subscription, notifications | All features and real states retained |
| D06 | Web admin and supervisor: navigation, lists, forms, filters, reviews, reports | Role permissions and workflow unchanged; dense practical UI |
| D07 | Flutter native student/auth UI across every route | Same visual language, native interaction, small/large phone |
| D08 | End-to-end visual, functional, accessibility and performance QA | Actual comparative evidence, CI and device tests |
| D09 | Owner-approved release | Coordinated main merge, one production web URL, signed APK, no bank publish |

QA matrix: 1440/1280 desktop, 768 tablet, 390/360/320 web mobile, Android small/large, 1.3x text scaling, AR/EN x light/dark, loading/empty/error/locked, keyboard/focus, touch and reduced motion. Target WCAG AA. Proposed web targets LCP <=2.5s, INP <=200ms, CLS <=0.1 in stated test conditions; do not report targets as measured outcomes. Compare before/after under same conditions. No unnecessary continuous animation or GPU load on problem/report screens. Do not regress prior report and notebook fixes.

## D08 — Final visual acceptance backlog (owner screenshots, 2026-12-01)
Keep the deployed Mathematical Architecture direction; refine it, never revert to a generic template. Preserve original animated purple/pink title accents (selected words or full titles), Möbius lab and meaningful mathematical geometry, stage colors, official logo, RTL/LTR, dark/light and reduced-motion behavior.

| Work package | Scope | Acceptance |
|---|---|---|
| VA01 shared design | Background density, heading scale, buttons, cards, icons, sidebar, navbar, breadcrumbs, pagination, skeletons and loaders | Consistent spacing, focus, touch targets, responsive layouts; no loss of navigation or controls |
| VA02 public | Home, stages and grade details, public plans, About, contact, privacy, login/register/recovery | Preserve signature title wave, interactive hero and localized content; unify plan comparison with student upgrade without prices or entitlement changes; preserve auth and CAPTCHA |
| VA03 student | Home, categories, category questions, solved, favorites, notebook, leaderboard, badges, challenge, exams, reports, settings, upgrade | Fix incomplete grid gaps; integrate favorite removal with row actions; compact exam form; preserve pink new, gold rewards, red challenge and semantic stage colors; retain five-item problem pagination |
| VA04 solve flow | Answer options, math wrapping, selected/incorrect/correct states, hints, retry, next, exports | Calm reading surface, accessible keyboard and touch, no changes to scoring or Premium gating |
| VA05 data integrity | Investigate 6/142 solved and 60 points on home versus zero report screenshot | Compare account, track, time and API contract using offline source and fixtures; no Aiven connection, fabricated values or backend changes without confirmed scope |
| VA06 admin/supervisor | Review actual screens, role-aware navigation, content review, tables/forms and release management | Maintain supervisor workflow, all permissions and optional/mandatory app updates; visual acceptance pending evidence |
| VA07 Flutter | Apply relevant shared refinements natively, verify physical Android device | Preserve Google login, accessibility, native animation and signed release workflow |
| VA08 acceptance/release | AR/EN × light/dark × 1440/1280/768/390/360/320; local fixtures, actual screenshots, CI and physical device | Record exact evidence; resolve blocking regressions; owner approval before coordinated main merge, production publish and signed APK; no bank release or preview environment |

Implementation evidence: batches 33–35 are staged in PR #168, not released or visually accepted. Continue VA02 public plans/upgrade and VA03 favorite action next, then remaining scoped items. No invented percentages or endless cosmetic iteration: close each item only with evidence. Read handoff for current commit/check status before edits.

## V2.0 — Mobile-first visual parity and device acceptance (2026-12-01)
The owner reviewed the actual Android 1.3.0 signed release in Arabic/light and considers web substantially more distinctive. This is a reopened mobile design gate, not an approved visual release. Keep the current web Mathematical Architecture direction as the reference, but design native mobile compositions rather than shrink desktop or repeat numbered panels with colored top rules. The prior roadmap remains valid for web; this section supersedes the superficial mobile refinement approach.

| ID | Deliverable | Acceptance |
|---|---|---|
| M01 | Native shared design system: typography, geometry, density, cards, icons, surfaces, inputs, states, navigation, loaders | One shared implementation per recurring component; consistent brand gradient, stage colors, semantic reward/status colors, dark/light contrast; readable Arabic and English; purposeful motion |
| M02 | Student home and achievement preview | Distinct architectural composition and meaningful progress visualization, compact useful hierarchy, aligned badge previews; preserve live stats, resume learning, certificates and activity |
| M03 | Stage/grade selection and category atlas | Remove oversized blank card space and duplicate headings/copy; stage geometry, clear selected state, accessible adaptive grid, existing navigation and entitlement unchanged |
| M04 | Solution studio and result dialog (P0) | Opaque readable options, visible selection/feedback, safe system insets; result header, scrollable content and footer must not overlap; PDF/Word and next/back reachable; loading/retry states; correct math rendering and existing gates |
| M05 | Problem lists, favorites, solved, error notebook | Shared cards and status/point/action hierarchy; explicit favorite removal with error/pending states; consistent review actions, five-item pagination; no accidental mutation |
| M06 | Achievements, leaderboard, daily challenge | Distinguishable earned/unearned, real ranking and privacy preference, red challenge progression, consistent segmented controls |
| M07 | Exams, certificates, analytics | Compact form, consistent tabs and action rows, meaningful chart/metric hierarchy; retain history, confirmation and downloads; shared math rendering in recent attempts; no raw delimiters such as $$ |
| M08 | Free/Premium parity | Match verified web benefit definitions and eligibility, conditional exam availability, correct actual export formats, current plan and activation behavior; do not invent features or prices |
| M09 | Settings, bottom navigation, auth and onboarding | Native distinctive navigation without changing destinations; consistent icon sizes and sections; no clipped system-bar content; preserve Google, recovery, verification and release policy |
| M10 | Native mathematical motion | CustomPainter/geometry, bounded entrance and state transitions, reduce-motion fallback, no permanent background animation in study/report flows; measure actual frame performance |
| M11 | Device acceptance | Actual before/after Android captures of every changed journey, AR/EN, light/dark, 320/360/390 logical px, tablet, 1.3x text, system gesture and 3-button nav, keyboard, scroll, modal/download/next; Flutter analyze/tests and signed build. No claims based only on code or fixture |
| M12 | Release | Owner approval, coordinated merge to main, existing signed APK pipeline and single web production URL. No mandatory update, bank release or Aiven access |

Evidence and priorities: user screenshots show bottom content visually crossing the Android navigation bar on solve and notebook/upgrade, cropped PDF/Word in the result dialog, weak answer labels, identical-looking badge tiles, uneven density, default-looking bottom navigation and over-visible plot background. Raw $$ appears in recent report attempts; inspect shared renderer before any content correction. Report on mobile shows 7/142, 70 points, 11 attempts, 72.7% accuracy; leaderboard 7 solved and 70 points. Earlier web screenshots 6/142 and 60 points on home but zero in report are not simultaneous evidence; compare same account/track/time and API contracts offline, without Aiven. Free/Premium text differs (CSV vs Excel, document/challenge benefits); verify contracts and preserve feature flags. No user email or other personal screenshot details copied into docs. Prioritize M04 safety/legibility and M01 foundation, then M02/M03, remaining M05–M10, M11/M12. All M packages are pending implementation as of this plan update. Web batches 33–39 are staged in PR #168, not released or visually approved; web acceptance continues alongside mobile without expanding scope.

## B01 — Web-wide mathematical button motion (owner correction, 2026-12-01)
Required before VA08/D09. [Detailed specification](button-motion.md). B01.1 inventory and computed-style audit; B01.2 real local motion specimens and canonical tokens; B01.3 migrate all public/student/admin/supervisor action families; B01.4 keyboard/touch/RTL/theme/reduced-motion and visual regression acceptance. Current source audit confirms conflicting wave overrides. Documentation only; implementation pending. No new preview or deployment.

B01 owner refinement: geometric fill first, square-corner standard buttons, restrained wave-edge signature variant; compare actual specimens before migrating every action role.

B01 copy acceptance (revised): header/mobile menu «تسجيل الدخول» / “Sign in”; marketing CTAs «انضم لنا» / “Join us”; distinct registration access retained. Preserve actual authentication labels and both auth routes. Verify guest/authenticated variants AR/EN.

B01-A: shared Button and home hero candidate geometric fill implemented, header sign-in retained, old broad color drift stopped, browser assertions authored. Pending actual CI and visual QA, wave-edge variant and remaining route-specific actions. No release.

B01-B: signature wave CTA and representative public/student controls migrated; shared admin action geometry aligned. Previous B01-A typecheck/build passed, browser smoke failed on two auth pages with React #418 (root cause open). New wave test/captures authored. Remaining exhaustive admin/supervisor and route-specific action inventory, hydration diagnosis, all-state visual QA and latest CI. Flutter M10 analyze/geometry/navigation passed, Android builds pending at observation. Next acceptance and remediation only; no release.

B01-C: staff/editorial/admin account controls migrated; focused production hydration regression gate added. Prior dev-mode diagnostics did not reproduce #418, root cause still open. Flutter M10 all five CI workflows passed; Web B01-B build/typecheck passed, browser result pending at observation. Remaining staff route-specific controls, actual hydration remediation if reproduced, latest CI and comprehensive visual/functional acceptance before release.

B01-D: remaining identified administration reporting/curriculum and authentication retry actions migrated, geometric/semantic cascade corrected and computed-style regression assertions added. Latest browser and CI results pending; hydration issue remains unconfirmed at component level. Next M11/VA acceptance and verified fixes only, not additional redesign scope. No release.

VA/M11-A: B01-B browser CI succeeded (356 PASS records, 24 architecture cases); actual artifact 15501492740 inspected, 184 PNGs and zero report errors. Visual review found and addressed English heading word split and legacy rounded continuation CTA, with new regression checks. New CI/visual evidence and physical Android acceptance pending. Hydration did not recur in B01-B; focused runs still required. No release.

VA/M11-B: prior B01-D browser 367 PASS, all 12 auth-focused visits passed, one confirmed reduced-motion CSS specificity failure addressed in b2695555; existing strict test remains. Visual-fix build/typecheck passed, newest browser and motion regression result pending. Intermittent hydration remains tracked; no root cause claim. Continue evidence-based acceptance only.

VA/M11-D: visually verified repaired hero word and square learning CTA in real fixture captures (24/24 public and 24/24 learner matrix cases passed). Latest motion checks passed in both preferences. Corrected ambiguous contact test selector; intermittent hydration now also observed on privacy, remains unresolved. Latest CI and physical Android acceptance pending. No new design scope or release.

VA/M11-E: prior browser 372 PASS, focused hydration 18/18, both motion checks passed; sole failure recovery submission showed accepted instead of unknown-email alert in actual screenshot. Mounted form readiness and submitted-field read hardened; exact POST and response regression added. Latest CI pending; no definitive root-cause or full hydration closure claim. Continue acceptance, not redesign.


VA/M11-G: Web recovery regression passed on 3bc2a1e5 (browser run 46681355459, 374 PASS records, 18/18 focused visits, report errors=[]); artifact 15506001277 opened and representative screenshots reviewed. No dedicated recovery PNG; intermittent hydration cause remains open. Flutter c011ad5c all five CI workflows passed; signed job skipped. Continue remaining visual/physical acceptance and report scope parity, then M12 approval only. No new design scope or release.


VA/M11-I: candidate Web canonical current-grade report view uses same existing backend contract as Flutter, with advanced analytics and legacy route retained. Fixture regression authored, CI and actual screenshot review pending. No live data or Backend changes. M12 remains gated.


VA/M11-J: wide report checks now cover both report views without removing existing assertions; focused hydration matrix extended to Premium after independent #418 recurrence. Flutter CI 5/5, fixture visual review 28 images complete; physical Android and Web CI remain open. No release.


Post-release owner corrections: grade report omitted nullable fields, Premium parity, logo-free geometric loader, skills popover, stage CTA. Candidate only; verify local fixture CI and visuals before owner release approval.

Post-release B: owner-approved calmer metric ribbon, loader contract updated and browser fixture repaired; candidate CI pending. Preserve dashboard CTA and layout.


## Owner clarification — heading hierarchy and statistics (2026-12-01)
Preserve the home hero's original final-word animated gradient, and preserve the layout of the approved dashboard. Other public multiword headings: use shared AccentHeadingText with a static brand gradient and restrained underline on the final word; single-word headings stay normal. Dark public statistics panels: white heading with a restrained light-lilac last-word underline, no animated gradient; preserve white data values. Student dashboard metric ribbon retains subdued violet gradient, white counts and gold reward values, unchanged layout, CTA and actual data. Gold is reserved for Premium/reward semantics; daily challenge stays red and stage titles retain stage colors. Do not recolor every heading, numbers, labels or individual question titles. Keep AR/EN, light/dark, reduced motion and public Home/About shared sections identical. Audit remaining public section headers and representative visual captures; CI and owner approval before deployment. No backend, database, bank or Flutter change.


## Statistics palette refinement — 2026-12-01
Owner asked for a more elegant non-wave alternative to the colored statistics band and durable documentation. Proposed design decision: use a restrained solid deep violet surface (#211832), with the brand purple/pink gradient confined to a 2px architectural top rule, no moving background, white numeric values, existing gold reward values (#ffe49a), existing separators, layout, responsive geometry and CTA unchanged. Preserve distinct dark public Home/About statistics and shared components. Use the same semantic contrast approach on light/dark; verify at 320/360/390/768/1280/1440, AR/EN, no overflow, reduced motion and actual fixture screenshots. This supersedes the preceding full-area subdued violet gradient candidate for the student metric ribbon only. Existing heading hierarchy, Premium gold, geometric loader without logo, square skills popover, stage CTA and report null-handling remain in scope. No Backend, Aiven, bank or Flutter changes. Review-only; no release until CI and owner approval.

Post-release headings: active About block headings migrated to static last-word emphasis; public Home/About shared references and metrics retained, functional/legal subheadings excluded. Next: test and actual visual evidence, no broad rework.


R01 follow-up: expanded local fixture coverage for explicit null, omitted accuracy, measured zero, Free entitlement and incorrect report scopes (HTTP 200). Existing aggregate and advanced report assertions retained. CI/visual evidence, export interaction and account/grade transition tests remain open; no release or new design scope.

R01 fixture CI a4b7960 passed 3/3 (385 PASS, report errors=[]); reviewed report, learner atlas and sampled public screenshots from 15515974084. Added focused actual loader/skills/CTA stage interaction cases; next CI and visual evidence pending. Export/account switch and live/device parity remain open.

R01 final fixture extension: actual bilingual PDF/XLSX download transport, exact scope parameters and invalid signature rejection; same browser session restoration across two fixture accounts and grade change. Native print and production document validity are not verified; new CI pending. No app changes or release.

R01–R07: 6f2e70f CI 3/3, 392 PASS, artifact 15523627069 reviewed for all new stage/export/account screenshots. Confirmed low contrast on legacy dark stage card; narrow shared-token ink fix plus actual contrast assertions added. New CI/revised captures pending. No expanded design scope; native print and device/signed APK gates remain separate.

2026-12-02: bf97a7f browser 391 PASS/1 fail (ambiguous route versus catalog loader selector; other three contrast cases passed), build/stage passed. Test now targets exact localized section status; same assertions retained. CI and revised visual evidence pending; no new application changes.


## Owner correction — original title wave and compact hero (2026-12-02)
After production release #169 the owner supplied screenshots: reduce the empty gap between header and home hero, and reuse the exact original animated emphasis on Mathematics/الرياضيات instead of static gradient plus underline on other brand editorial headings. This supersedes the static brand-heading rule only. Keep the original hero effect, last-word default, single-word plain heading rule, existing dark statistics on-dark exception, stage semantic colors and functional labels. Use shared AccentHeadingText brand variant with sr-title-accent; no new animation or underline. Home hero top padding clamp(12px,1.5vw,24px), existing horizontal spacing, artwork, layout and actions preserved. AR/EN, reduced motion and responsive regression required. No extra redesign, production release or other repository changes without approval.

R08/R09: implement two owner corrections, test actual header gap and computed wave parity with hero across public references/stages, preserve reduced motion and dark metrics. Await CI/visual review and new owner approval.


## Owner correction — dashboard title wave parity (2026-12-02)
Owner explicitly extended the original hero title wave to Web dashboard main headings. Shared WorkspacePageHeader and learner dashboard home h1 use canonical sr-title-accent, including standalone page titles; existing text-gradient-math dashboard headings already share the same 12s mw-title-wave CSS. Keep existing emphasis extent for dashboard page titles; do not animate metric values, stage/category names, question text, operational subheadings, or semantic daily challenge red. Public last-word policy and dark statistics exception remain. Preserve reduced motion and forced-colors accessibility. No layout/behavior/API change or release before approval.


## Owner clarification — complete page title emphasis (2026-12-02)
Public brand headings: one word uses the full original wave (e.g. الباقات/Plans); multiword headings use the existing last-word default. Dashboard main brand titles use the original wave across the entire title, including the shared public/student plan page when used for Account upgrade. Only titles, not other copy, counters, question text or semantic status colors. Preserve explicitly approved dark statistics treatment and daily challenge red. Shared AccentHeadingText supports accent='all'; no separate animation. This supersedes earlier single-word plain rule for brand headings.


## Owner correction — public stage parity and hero fold (2026-12-02)
Owner prefers existing home stage cards over the colored heading/action version on /stages. Both public pages use one PublicStageGrid, preserving home typography, geometry, description and link; stage heading and Explore label stay neutral, only arrow uses stage hue (dark mode uses a contrast-adjusted mix of the same hue). Existing locked StagePremiumCard is not changed. Home hero keeps compact top padding and original artwork/title, but reduces vertical desktop spacing at <=900px viewport height so both full CTA buttons fit with breathing room on representative laptop screens. No clipping, fixed height or shrinking tap target. Mobile stacked layout unchanged. Test actual card markup/computed parity at existing 24 viewports and laptop CTA bounds at 1366x768 / 1280x720. No new deploy before CI and owner approval.


## R14 — stable plan comparison across auth states (2026-12-02)
Owner screenshots show seven Premium benefits as guest versus eight after sign-in. Source: getPremiumBenefits(exams?.Enabled===true) and student-only authenticated availability query. Keep the eight-item comparison catalog identical for guest, signed-in public and student upgrade, explicitly qualify custom exams/certificate with availability. The activation celebration still uses the server-confirmed list; actual exam availability, gating, permissions and endpoint behavior remain unchanged. No new request or backend change. Fixture checks require exact eight ordered items and the exam qualifier in AR/EN for guest and authenticated public/upgrade. CI pending; no merge or deployment.


## R15 — shared social buttons (2026-12-02)
Owner wants contact social icons square exactly like the footer. Extracted the existing footer control into SocialBrandLink, reused by both surfaces: 44×44px square, 16px icons, neutral gray, same brand gradient on focus/hover, reduced-motion press handling, accessible label and safe external-link attributes. Preserve each surface's existing dynamic published-link selection, heading and alignment. Fixture now supplies four published links and checks exact contact/footer dimensions, colors, links and keyboard focus parity. No settings, URL or API changes; no production release. New CI and visual evidence pending.


## R16 — premium mathematical celebrations (2026-12-02)
Owner rejects generic confetti on correct answers and Premium activation and asks for more refined motion and optional sound. Shared CelebrationSeal renders a mathematical construction orbit/hexagon and semantic check or crown, finite reveal, green answer and gold Premium. Answer retains existing 850ms handoff to result/solution dialog, no interception of input; reduced motion skips overlay. Premium seal stays in its existing accessible scrollable dialog, no additional blocking delay. Shared local browser sound preference is opt-in/off by default for classrooms; original quiet synthesized three-note success and five-note upgrade chimes use Web Audio, prepared on explicit submit gesture and played only after server-confirmed correct result or confirmed Premium account refresh. Browser audio denial/error is silent; no external assets, no sound on wrong answer or page load. No score, permissions, retry, export, redemption, API or backend changes. Device/audio and actual visuals still require verification. No merge/deploy before approval.


## R16 validation checkpoint — 2026-12-02
- e6e19e6 build/typecheck passed; browser 46844069549/job 143331750218 recorded 374 PASS, 24 FAIL. 18 plan failures due to incorrectly scoped Playwright `has` locator (now page-relative); four 1440 stage parity failures differed only by 2px raw card width, now check equal normalized width share plus exact markup, typography, spacing, color and motion. Two independent intermittent hydration #418 incidents (home EN 320 and contact EN 430 dark) remain unresolved; assertions retained, no suppression or claim of fix. Added six real interaction fixture cases covering correct/wrong answers, accepted/rejected upgrade, opt-in and silent mode, reduced motion and scheduled note count/close via instrumented AudioContext. This is not a real audio listening test. No production changes. Separate backend email PR #258 3abac04 passed six workflows including policy smoke covering ten bilingual sample templates; inbox visuals and owner approval remain pending.


## R16 — confirmed-upgrade dialog lifecycle (2026-12-02)
- HEAD 9d94803: stage/build passed; browser 46848928572/job 143348273062: 400 PASS / 4 FAIL. All 22 earlier plan/card parity failures gone. Three answer celebration scenarios and rejected upgrade passed; both successful upgrade dialogs timed out; two intermittent React #418 events on forgot-password/contact remain. Source inspection identifies a concrete lifecycle hazard: refreshUpgrade resets usersApi (including getStudentOnboarding); AuthGuard requires a confirmed Complete result and can unmount the activation page, losing its success state/audio. Replace only this same-account reset with relevant tag invalidation; tag previously untagged subscription-sensitive exam/certificate/session queries. Keep onboarding/auth guards, sign-out/account-switch resets, server verification, problem/stat cache resets, and no-repeat redemption unchanged. Regression still requires successful dialog, actual profile transition, current-plan marker, exact note count; add failure snapshot/profile/audio diagnostics. Causal hypothesis awaits browser confirmation; no claim that #418 is fixed. No Backend/Aiven/bank/Flutter or production changes.
