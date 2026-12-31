# MI-003: static site audience measurement pilot

The static website has no account, database or API. No provider tag runs or makes any request by default. The two flags and blank measurement ID in assets/site.js intentionally fail closed. No Meta Pixel, Conversions API or Clarity is present. 

Do not enable on production now. Before approval: confirm child/parent and visitor privacy requirements, review consent UX, check that age self-affirmation is appropriate (it is not verified age), review/new privacy notice, dedicated non-advertising GA4 web stream, disable enhanced measurement, Google Signals, Ads linking, remarketing and personalization in GA admin; verify raw network traffic, allowed pages, no query/hash/referrer, reject/withdraw, cookie cleanup, and test property only. Google tag is isolated to the static full-document site, not the authenticated SPA. Basic consent mode: no Google script before adult opt-in. The opt-in is session-scoped, ads consent remains denied, no explicit account identifiers. Host-only pilot cookies may be created after consent; data already collected cannot be recalled by withdrawal. Query/hash or referrer with query/hash blocks loading; this intentionally excludes some campaign traffic. No automatic deployment. Existing site.js theme and geometry remain unchanged.

Sources: https://developers.google.com/tag-platform/security/concepts/consent-mode
https://developers.google.com/analytics/devguides/collection/ga4/reference/config
https://developers.google.com/analytics/devguides/collection/ga4/views
https://business.facebook.com/business/data-privacy/compliance

Static SEO: sitemap.xml lists the 18 existing localized public pages and bilingual hreflang pairs; robots.txt advertises the canonical sitemap. Do not submit to Search Console/Bing until the approved static deployment and HTTP 200 verification on the live domain. No submission performed.
