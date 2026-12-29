# Dutch local QA (not a launch configuration)

This preview enables the staged Dutch catalog, locale navigation and student API language requests only in development when the backend is explicitly set to a loopback /api URL.

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api
NEXT_PUBLIC_DUTCH_QA_ENABLED=true
```

Run the existing development command using a disposable, full-schema local PostgreSQL database and local backend. Enable DutchContent only on that backend after approved content has been staged and verified. Do not point it at Aiven or a production service. The /nl route is closed without the flag or in production mode. NL preview pages are noindex. No public activation is approved. The v037 minimal rehearsal DB is not a full API database.

Known remaining gates: inline copy, track/journey labels, API endpoint coverage, source issue approvals, and end-to-end testing against a synthetic learner. API responses can intentionally fall back to EN when Dutch data is absent or not approved. Never treat a successful HTTP response alone as proof of Dutch content.
