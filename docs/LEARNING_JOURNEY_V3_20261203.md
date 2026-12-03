# MathSuper — Learning Journey V3
Owner direction 2026-12-03: guided learning, not an analytics card grid. Canonical label رحلتي التعليمية / My Learning Journey; CTA تابع رحلتك / Continue your journey. Place before topics in Learning paths. Free/Premium rules, route compatibility, scope/export isolation unchanged.
## Execution gates
1. Navigation + connected, responsive category stations (this batch). Recommendation uses existing real practice state, not inferred mastery or prerequisites; prefer started unfinished then an available topic. Track links only with valid track scope. Legacy/no-scope fallback stays existing category explorer.
2. Align mobile navigation and screen; preserve account/grade scope, test 320px, RTL/LTR, light/dark, keyboard/tap access.
3. Curriculum contract: separately review teacher-authored grade-specific skill sequence, existing learning sessions and prerequisite evidence. Do not equate solving all questions with mastery; no fabricated milestones. Define discover/explain/worked example/practice/review/transfer, measure actual learning. Any backend schema/API change needs separate review, no bank/Aiven work in this batch.
4. Red daily mission and custom exam journey: use existing actual server state, preserve grading, time, entitlement, certificate and attempt rules; no new streak or rewards without support.
5. Cross-platform verification: no duplicated analytics or requests on mount; scope invalidation, reset, Free first two categories, Premium access, completed/empty/error/unknown, grade switching, exports, responsive screenshots, reduced motion, actual devices.
6. Merge/deploy/APK only after review/approval; no production changes in this branch.

## Batch J03 visual refinement — 2026-12-03
- Alternating standalone geometric station markers, continuous responsive curve halves aligned to variable-height rows; complete adjacent segments only when both topics are completed. No fabricated progression, no continuous animation. Labels remain real, accessible and scope-bound. Mobile-width rail preserves text space. Flutter parity and CI/visual acceptance remain separate gates.

## Batch J04 — published learning goals, 2026-12-03
- Existing PublishedTrackDetail contains bilingual category description, skill names/descriptions and example problem titles. It does NOT supply a reviewed prerequisite graph, skill order or worked examples. Reuse scoped content in the practice destination without new Web requests. On mobile reuse catalog cache and verify track progress access before entering practice. Never call examples worked solutions or invent mastery. True curriculum order and explanatory learning modules remain separate reviewed content tasks.

## Batch J05 — daily challenge and custom exam expedition
- Align red daily mission and purple exam phases with geometric station vocabulary. Return to canonical learning journey from daily and finished exams. Preserve server question order, answer submission, completion, result, exam grading and certificate policy. No new scores or inferred mastery. Web responsive smoke currently has a React hydration failure outside the validated typecheck/build; investigate before release.

## Batch J06 — milestone presentation
- Reuse finite mathematical seal language for actual grade completion, answered daily challenge and finalized exam. Neutral assessment completion for non-pass. No points, badges or certificates fabricated or awarded, no automatic sound. Revisit static, finite motion only on same-scope completion transition; respect reduced motion. Verify exact state, scope, and RTL/LTR on both clients. Android debug compatibility previously failed on Maven 429; signed build and regression passed. Web hydration investigation remains open.

## Batch J07 — distinguish sequence, resume and evidence
Read-only source verification: LearningTracksController.Detail orders category rows by Category.Order/Id and published skills by SortOrder/Id; CurrentGradeReportsController preserves category order. Continue is Premium-only and selects unattempted problems, not last activity. Use existing ordered response, prefer unfinished started practice for resume and separately offer earliest available incomplete station if different. Display only server-provided problem mastery, not skill mastery or inferred prerequisites. Number published goals in returned order. Prerequisite edges exist in the backend model but are not returned by track detail; reviewed sequencing and worked-example content need separate curriculum work. No backend/Aiven/content mutation.

## Batch J08 — existing guided sessions
Read-only review confirms existing sessions already implement correct-to-advance, reviewed hints and structured solutions after successful answers. Align their progress and confirmed completion with Journey V3 and canonical journey return; do not duplicate or change session endpoints, feature flags, answer, retry or reward semantics. This is post-answer worked-solution learning, not a new pre-practice lesson. Prerequisite/skill-level mastery remains unimplemented.

## Visual reset — Mathematical Worlds, 2026-12-03
User rejected the repetitive timeline direction. Replace the station icon/text-row presentation with a continuous illustrated mathematical atlas: floating geometric structures using existing stable TopicGeometry category mappings, distinct silhouettes (peaks, steps, blocks, orbits), current portal, real completion and locks, responsive alternating composition, dark illustration surface in both themes. Keep the existing practice and entitlement logic, actual names and metrics. No generated image assets or network calls. Acceptance requires actual screenshots on both platforms, not a conceptual drawing; daily/exam visual reset follows this map. Last pre-reset commits d71eb37/c89f965 passed all recorded workflows.

## Mathematical Worlds — expedition scenes
- Daily challenge: red geometric portal landscape, actual server-provided question count/order, correct/review/current states remain explicit; same next-question action.
- Custom exams: three ascending structures (preparation, climb, summit); preserve current/completed semantics and do not disclose correctness until finalization. Both use deterministic vector scenery, no assets or requests. Previous atlas builds and smoke passed (71db4fd / 11945b5); new scene validation pending.

## Visual QA — atlas polish
Inspected actual fixture screenshots from Web artifact 15702766220 (1440 and 390 Arabic dark) and Flutter artifact 15702375685 (390 Arabic dark), not a generated mockup. Identified inherited top borders breaking continuity, excess map width/vertical spacing, repeated rectangular station labels and outlined actions. Remove the inherited borders, use compact soft captions with a single emphasized active action, preserve all original labels, mastery, access and routing. Flutter fixture header still used the old title; update fixture only. New screenshots required before visual acceptance.

## Visual interaction — enter the mathematical world
The artwork and caption form one accessible link for available topics (not a second duplicate CTA). Locked/unverified stations retain their existing noninteractive state. Hover/focus lifts the artwork briefly; reduced-motion respected. Same navigation, no new requests. Add dedicated Flutter expedition captures for actual design review.

## Visual QA — focus on active daily portal
Inspected actual Flutter fixture captures from artifact 15703687091 (Arabic dark, English light, and Arabic journey). The ascent is visible; the active daily portal lacked sufficient visual distinction from future gates. Make the active gate filled crimson with a bright continuous halo and play indicator; mute future gate outlines, preserve completed/review states and all existing navigation and entitlements. This is purely visual, with no inferred results.

## Release acceptance — Mathematical Worlds
Stop adding cosmetic features until the latest CI and dedicated scene screenshots are reviewed. Keep both draft PRs open until current heads pass responsive Web smoke, Flutter full regression, signed APK and compatibility build. Verify Arabic/English, light/dark, no horizontal overflow, accessible direct world entry, locked worlds without an entry link, actual next-question order, and return navigation. Flutter explorer launched from the journey now has an explicit app bar/back affordance. Reviewed earlier Flutter fixtures and signed build #966; latest active-portal changes still require validation. This is a client-experience release only; reviewed curriculum prerequisites, new lessons and adaptive mastery remain separate work. Do not deploy, merge, alter backend or mutate bank data without the owner's approval.

## Final visual correction — exam artwork
Reviewed real Web screenshots from successful run 47075621354 (artifact 15705120273) and latest Flutter captures (15704214376). Web exam artwork inherited the old filled current-step background and caption-dependent intrinsic width. Set explicit equal-width artwork constraints and transparent backgrounds for every phase; assert both in the existing responsive smoke. No new functionality. Latest Flutter PR run 47076672988 passed tests but its APK signing job was skipped; the approved Android workflow intentionally permits signing only on manual dispatch of main, not a draft PR. Do not equate PR CI success with a produced signed APK. Latest actual signed artifact must be verified after authorized merge and dispatch.
