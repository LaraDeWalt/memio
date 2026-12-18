# Architecture

The current pilot is deliberately account-private. A single `workspaces` row contains a validated JSON document and monotonic revision for one stable, Site-scoped authenticated user ID. D1 atomically inserts the first revision or updates only the expected revision. A stale browser receives HTTP 409; its draft is not silently uploaded over newer work.

This representation keeps person-and-relationship imports atomic. It is suitable for the personal pilot, not a finished global genealogy graph. Limits are 10,000 people, 40,000 relationship edges, 5,000 posts, and a 6 MiB document request. Future multi-user collaboration needs normalized shared records, per-record versioning, provenance and explicit access control.

## Genealogy

Persons contain `id`, `fullName`, `birthDate`, `deathDate` and `lifeStatus` (`alive`, `deceased` or `unknown`). Date fields are strings so partial and uncertain dates remain representable. The life status is selected separately; deceased people may have no known death date. Existing snapshots/backups without `lifeStatus` are upgraded on read and save: an exact, case-insensitive, trimmed `Elossa` is alive and removed from the death-date field; other non-empty death texts remain deceased, and an empty death field means unknown. Reads do not rewrite stored data or bump its revision. Saves persist the normalized records with the normal concurrency check. The server rejects contradictory explicit status and death text. No sex, location or source-profile administrator fields are stored.

A `parent` edge means `from` is the child and `to` is the parent. Spouse and sibling edges are symmetric. Children are derived by reversing parent edges; siblings can also be found by a shared parent. The server rejects missing targets, duplicate edges, self-links and ancestry cycles.

## API

| Route | Authorization / behavior |
| --- | --- |
| `GET /api/state` | Own workspace and own media metadata; no-store |
| `PUT /api/state` | Own workspace; same-origin check, bounded JSON read, whitelist validation, ownership checks, atomic revision comparison |
| `POST /api/media` | Own upload; allowed MIME types, explicit content length, streamed byte limit |
| `GET /api/media/:id` | Own object only; supports byte ranges for video; no-store |

Sites dispatch injects `oai-authenticated-user-id`. Missing identity produces 401. Service bypass access alone does not grant an end-user identity. The deployment must remain behind Sites dispatch; do not expose this Worker directly on an origin that trusts arbitrary caller-supplied identity headers.

A post references private media IDs. The server checks every referenced ID against the authenticated account's media inventory. File paths include the authenticated owner. No bucket URL is exposed to the client.

The app checks image types and a 10 MiB limit, and supports MP4, MOV and WebM video up to 100 MiB. Codec playback depends on the device; there is no transcoding. Per-account inventory has a nominal 1 GiB limit. It is a pilot usage guard, not a transactional billing quota under simultaneous uploads.

Uploaded files are retained even after a post is removed. This permits restoring a JSON backup. A media lifecycle, permanent account deletion and quota management are future work before public launch.

## Offline and concurrency

The service worker is network-only and stores no private records or media in caches. Browser localStorage is used only for the vertical/horizontal feed preference. It is not a database or authentication mechanism.

The user refreshes from the cloud via Settings, or reloads the app. Real-time change subscriptions are not implemented. Sequential saves use the latest confirmed revision; stale simultaneous writes fail visibly. Backups and explicit restore can replace the workspace; original media must be downloaded separately.
