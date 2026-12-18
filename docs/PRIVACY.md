# Privacy in the personal pilot

This document describes implementation, not a public-service privacy policy or legal notice.

- The hosted pilot remains owner-private at the Sites access layer.
- All records and media are additionally scoped to the authenticated user ID in server code.
- The profile contains a name, optional introduction and post gallery. It never contains genealogy relationships or a tree position.
- All genealogy records are private, including deceased people in this first release. The world family tree remains a future product feature.
- Screenshot imports are shown locally and are not uploaded or retained. The user manually chooses the name, date texts and relationships to save.
- Uploaded post images/videos are retained in private R2 storage; captions, tags, comments, recognition suggestions and votes are retained in D1.
- There are no OpenAI requests, facial recognition, tracking pixels or application analytics in this release.
- Account data and private backups are excluded from GitHub. Do not commit .env files, runtime state, database dumps or user media.
- Removing a person/post removes it from the current workspace, but a one-step browser-session undo and user-held backups may retain it. Post media are retained independently for restoration. Permanent account/media deletion and formal retention controls are not yet available through the UI.
- Use private backups responsibly. JSON includes family information and private media identifiers. It does not contain original media bytes or authentication credentials.

Before expanding the audience, implement community access rules, living-person protections for shared graphs, consent/source provenance, reporting/moderation, deletion and retention controls, abuse limits and a proper privacy notice.
