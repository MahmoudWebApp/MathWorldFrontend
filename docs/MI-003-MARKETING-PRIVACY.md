# MI-003 — public audience measurement, review only

The normal MathSuper application contains private learner routes and accounts. No third-party analytics script is loaded into the Next.js SPA. The proposed first-party relay sends only a manually allowed AR/EN public pageview after adult opt-in; it refuses authenticated cookies and private paths. It uses a fresh random client_id per event, so unique-user, session, attribution and conversion reports are not reliable. This is intentionally a restricted page-count pilot, not a release of general GA4 tracking.

All settings are off/blank in .env.example. No key is required for build/tests. Do not configure production today. Before enabling: review child/parent and other applicable privacy obligations; obtain explicit owner approval; verify accurate privacy notice and consent UX, GA4 property/stream and settings, disable Google Signals/ads personalization and enhanced measurement, confirm no Ads links or audiences; require infrastructure request-rate limits on the relay, test browser network logs and revocation in isolated QA, verify real GA4 payload in a test property. Keep the server secret server-side only. Consent is session-scoped, no stored client ID, no account, question, score, referrer, query or hash sent. This code cannot validate age; self-affirmation is not an age-verification solution. Do not enable on an audience for which this is insufficient.

Meta Pixel and Conversions API remain intentionally absent (not merely consent-denied). No Clarity, remarketing or mobile SDK. Existing student/admin first-party analytics untouched. Search Console/Bing are separate from visitor tracking; verify sitemap and domain via existing accounts after release.

Sources:
- https://developers.google.com/analytics/devguides/collection/protocol/ga4
- https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference
- https://developers.google.com/tag-platform/security/concepts/consent-mode
- https://business.facebook.com/business/data-privacy/compliance
