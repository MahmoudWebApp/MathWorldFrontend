---
name: mathsuper-creative-redesign
description: Required workflow for MathSuper visual redesign, UI/UX, creative motion, mathematical graphics, visual QA and continuation of design work on Next.js and Flutter. Read roadmap and handoff before editing.
---

# MathSuper Creative Redesign

Owner direction: "ستايل مابدي ياه تقليدي بدي ياه مستوحي من رياضيات". A complete visual transformation, not cosmetic changes to the old layout. Architecture, computational geometry and mathematics define composition, typography, interaction and motion; not just equations or decorative grids.

## Start every session
1. Read [roadmap](references/roadmap.md) and [handoff](references/handoff.md). Canonical detailed Arabic plan: https://docs.google.com/document/d/11lgxBkxPoPqEJPGNb1L8Veb0mMn1co1zhhaaYae9YXg/edit
2. Check actual branch, files, PR and previous evidence. For "تابع/استمر" resume the next incomplete task rather than repeat a plan.
3. Preserve working product behavior, data, logo, brand gradient #5c24ff/#ff2399, AR/EN RTL/LTR, light/dark, stage colors, role and Premium rules, report exports and performance fixes.
4. Work on temporary review branches only. No production deployment, merge, database access, bank changes, paid assets or feature changes without separate approval. Respect existing Next.js agent rules.
5. Update handoff with dated evidence and next task before ending each batch.

## Ten modules
- visual-direction: reject cosmetic restyling; compare composition and personality without logo; use independent original designs.
- architectural-layout: spatial hierarchy, asymmetrical grids, mathematical proportions, intentional whitespace and varied composition; never sacrifice navigation clarity.
- design-system: tokens, typography, buttons, cards, menus, forms, dialogs, tables, tabs, feedback, skeleton, loaders, empty/error/locked and focus states; specify geometry and interaction.
- creative-motion: Framer Motion first on web, native Flutter animation; finite purposeful transitions, reduced motion, no scroll hijacking.
- mathematical-graphics: SVG/parametric curves first; WebGL/GLSL/Three.js only when justified; preserve math legibility and fallbacks.
- web-redesign: preserve Next.js routes, auth, i18n, SEO and APIs. Prototype, review, implement, regression-test.
- flutter-redesign: native widgets, CustomPainter and appropriate repaint isolation; no WebView imitation. SafeArea, RTL, text scaling and Android testing.
- visual-qa: real before/after screenshots for complete journeys, all modes and sizes; review interactions, not only CI.
- performance-guard: benchmark comparable conditions, preserve caches and authorization; no Aiven access for design. Document actual measured results.
- project-handoff: durable status with scope, evidence, commit/PR, blockers, approval and next task.

## Completion gates
Code implemented is not visually approved. No fabricated render, metrics, or status. Owner delegated all visual direction and component decisions until the full redesign is ready (2026-12-01). Do not pause for intermediate choices. Document decisions; final visual acceptance and production release remain separate. Preserve signed APK workflow. See detailed roadmap.

## Owner clarification — public title motion (2026-12-01)
Preserve the original animated purple/pink gradient on selected words or the entire title in public headings, using existing sr-title-accent / text-gradient-math and mw-title-wave. The owner explicitly likes this signature effect; do not remove it when simplifying backgrounds or button decoration. Keep the static gradient for reduced-motion preferences and maintain contrast on dark surfaces. Do not spread the effect to all text or override semantic stage colors.

## Owner clarification — shared section parity (2026-12-01)
Repeated sections with the same purpose and content must use the same canonical component, default variant, CSS tokens, responsive behavior and motion across routes. Home and About impact statistics and curriculum references must be visually identical in the same locale, theme and viewport; public plans and student upgrade must share their comparison component, with only necessary context/auth actions differing. Never copy a section into a separate page-specific implementation. Include shared-section parity checks in visual acceptance. Preserve legitimate context-specific functionality.

## Owner clarification — mobile v2 and visual parity (2026-12-01)
Actual Android screenshots supersede visual approval based on fixture renders. Mobile must reach the web's design quality with a native composition, not repeated top-color rules or default Material layouts. Preserve the original web title wave; use meaningful native motion with reduced-motion support. Repeated surfaces use one canonical component per platform, matched tokens, semantic colors, labels, states and verified feature contracts. Prioritize SafeArea and dialog action visibility, correct math rendering, actual device evidence. Never mark an item closed without its acceptance evidence. See M01–M12 in roadmap.

## Owner clarification — button motion (2026-12-01)
Web-wide B01 is required before visual acceptance. Restore a refined wave on signature CTAs, keep fixed purple/pink identity (no blue/red/blue cycling), and give utility and semantic actions distinct restrained hover/focus/press states. Read [button motion specification](references/button-motion.md) before touching buttons. Preserve existing title motion, semantics, reduced motion and role behavior.

B01 priority: geometric fill-on-hover with square corners (border-radius: 0) for standard Web action buttons; retain a restrained wave-edge variant for signature CTAs. See button-motion.md for exceptions and tests.

Public account CTA copy (latest owner decision): desktop/mobile header «تسجيل الدخول» / “Sign in” for returning users; marketing entry CTAs «انضم لنا» / “Join us”. Preserve distinct registration access and actual auth labels. See B01 spec; do not globally rename login translations.


## Owner clarification — heading hierarchy and statistics (2026-12-01)
Preserve the home hero's original final-word animated gradient, and preserve the layout of the approved dashboard. Other public multiword headings: use shared AccentHeadingText with a static brand gradient and restrained underline on the final word; single-word headings stay normal. Dark public statistics panels: white heading with a restrained light-lilac last-word underline, no animated gradient; preserve white data values. Student dashboard metric ribbon retains subdued violet gradient, white counts and gold reward values, unchanged layout, CTA and actual data. Gold is reserved for Premium/reward semantics; daily challenge stays red and stage titles retain stage colors. Do not recolor every heading, numbers, labels or individual question titles. Keep AR/EN, light/dark, reduced motion and public Home/About shared sections identical. Audit remaining public section headers and representative visual captures; CI and owner approval before deployment. No backend, database, bank or Flutter change.


## Statistics palette refinement — 2026-12-01
Owner asked for a more elegant non-wave alternative to the colored statistics band and durable documentation. Proposed design decision: use a restrained solid deep violet surface (#211832), with the brand purple/pink gradient confined to a 2px architectural top rule, no moving background, white numeric values, existing gold reward values (#ffe49a), existing separators, layout, responsive geometry and CTA unchanged. Preserve distinct dark public Home/About statistics and shared components. Use the same semantic contrast approach on light/dark; verify at 320/360/390/768/1280/1440, AR/EN, no overflow, reduced motion and actual fixture screenshots. This supersedes the preceding full-area subdued violet gradient candidate for the student metric ribbon only. Existing heading hierarchy, Premium gold, geometric loader without logo, square skills popover, stage CTA and report null-handling remain in scope. No Backend, Aiven, bank or Flutter changes. Review-only; no release until CI and owner approval.


## Owner correction — original title wave and compact hero (2026-12-02)
After production release #169 the owner supplied screenshots: reduce the empty gap between header and home hero, and reuse the exact original animated emphasis on Mathematics/الرياضيات instead of static gradient plus underline on other brand editorial headings. This supersedes the static brand-heading rule only. Keep the original hero effect, last-word default, single-word plain heading rule, existing dark statistics on-dark exception, stage semantic colors and functional labels. Use shared AccentHeadingText brand variant with sr-title-accent; no new animation or underline. Home hero top padding clamp(12px,1.5vw,24px), existing horizontal spacing, artwork, layout and actions preserved. AR/EN, reduced motion and responsive regression required. No extra redesign, production release or other repository changes without approval.


## Owner correction — dashboard title wave parity (2026-12-02)
Owner explicitly extended the original hero title wave to Web dashboard main headings. Shared WorkspacePageHeader and learner dashboard home h1 use canonical sr-title-accent, including standalone page titles; existing text-gradient-math dashboard headings already share the same 12s mw-title-wave CSS. Keep existing emphasis extent for dashboard page titles; do not animate metric values, stage/category names, question text, operational subheadings, or semantic daily challenge red. Public last-word policy and dark statistics exception remain. Preserve reduced motion and forced-colors accessibility. No layout/behavior/API change or release before approval.


## Owner clarification — complete page title emphasis (2026-12-02)
Public brand headings: one word uses the full original wave (e.g. الباقات/Plans); multiword headings use the existing last-word default. Dashboard main brand titles use the original wave across the entire title, including the shared public/student plan page when used for Account upgrade. Only titles, not other copy, counters, question text or semantic status colors. Preserve explicitly approved dark statistics treatment and daily challenge red. Shared AccentHeadingText supports accent='all'; no separate animation. This supersedes earlier single-word plain rule for brand headings.


## Owner correction — public stage parity and hero fold (2026-12-02)
Owner prefers existing home stage cards over the colored heading/action version on /stages. Both public pages use one PublicStageGrid, preserving home typography, geometry, description and link; stage heading and Explore label stay neutral, only arrow uses stage hue (dark mode uses a contrast-adjusted mix of the same hue). Existing locked StagePremiumCard is not changed. Home hero keeps compact top padding and original artwork/title, but reduces vertical desktop spacing at <=900px viewport height so both full CTA buttons fit with breathing room on representative laptop screens. No clipping, fixed height or shrinking tap target. Mobile stacked layout unchanged. Test actual card markup/computed parity at existing 24 viewports and laptop CTA bounds at 1366x768 / 1280x720. No new deploy before CI and owner approval.


## R15 — shared social buttons (2026-12-02)
Owner wants contact social icons square exactly like the footer. Extracted the existing footer control into SocialBrandLink, reused by both surfaces: 44×44px square, 16px icons, neutral gray, same brand gradient on focus/hover, reduced-motion press handling, accessible label and safe external-link attributes. Preserve each surface's existing dynamic published-link selection, heading and alignment. Fixture now supplies four published links and checks exact contact/footer dimensions, colors, links and keyboard focus parity. No settings, URL or API changes; no production release. New CI and visual evidence pending.


## R16 — premium mathematical celebrations (2026-12-02)
Owner rejects generic confetti on correct answers and Premium activation and asks for more refined motion and optional sound. Shared CelebrationSeal renders a mathematical construction orbit/hexagon and semantic check or crown, finite reveal, green answer and gold Premium. Answer retains existing 850ms handoff to result/solution dialog, no interception of input; reduced motion skips overlay. Premium seal stays in its existing accessible scrollable dialog, no additional blocking delay. Shared local browser sound preference is opt-in/off by default for classrooms; original quiet synthesized three-note success and five-note upgrade chimes use Web Audio, prepared on explicit submit gesture and played only after server-confirmed correct result or confirmed Premium account refresh. Browser audio denial/error is silent; no external assets, no sound on wrong answer or page load. No score, permissions, retry, export, redemption, API or backend changes. Device/audio and actual visuals still require verification. No merge/deploy before approval.

## R17–R21 — student journey and reward correction (2026-12-02)
Follow [the owner-approved student journey requirements and checkpoint](references/student-journey-20261202.md) before further edits. No image generation, no duplicated report UI, preserve PDF/XLSX/print, distinct daily/exam journeys, bright emblem gold on Premium/point icons and point numbers, not brown. No production release or Aiven/bank access without approval.

- [Dashboard grid unification, canonical private routes and shared padding (2026-12-02)](references/dashboard-grid-unification-20261202.md)


## Active owner correction (2026-12-03)
Read [student-experience-correction-20261203.md](references/student-experience-correction-20261203.md) before any further student UX work. Do not add unsolicited learning content or features; first-paint title parity and real interactive acceptance required. This plan supersedes prior journey acceptance claims.

## Active adaptive UX strategy (2026-12-03)
Read [adaptive-student-ux-20261203.md](references/adaptive-student-ux-20261203.md) and latest handoff first. Age-appropriate usability, one clear action, minimal learner-facing copy, stage/grade selection through one entry, measurable performance and meaningful real-state progress supersede visual-only acceptance. Use existing catalog metadata, not inferred personal age. Preserve data, access, bilingual behavior and reduced motion. Review and release only after evidence and owner approval.
