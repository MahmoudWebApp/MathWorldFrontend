# MI-002 brand configuration (review only)

`mi-002-social-links.json` contains the approved list, not a complete PUT request. Do not send it directly.

1. With an authorized administrator in an approved environment, GET `/api/admin/platform/brand` and retain the complete response as a rollback record.
2. Prepare `{ Revision: response.Revision, Profile: { ...response.Profile, SocialLinks: approved.SocialLinks } }`. Use the current revision unchanged; the server increments it on success. Never overwrite unrelated profile properties.
3. Only after explicit production approval, PUT to `/api/admin/platform/brand`. On 409, re-read and review the current profile before retrying. Verify public GET `/api/platform/brand` and the 13 enabled links; verify web and mobile display.
4. Rollback uses the saved Profile with the then-current revision and the same approval gate.

Backend verified: PlatformBrandController, PlatformBrandService (main). AdminOnly; max 20 unique platform entries. No live request or database write performed. Telegram deferred; Truth Social and GitHub excluded.
