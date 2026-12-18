# Operations

## Development profiles

The included starter supports portable and managed-Linux profiles. For a fresh portable clone, `npm ci` and `npm run dev` use the default portable behavior. The starter profile is stored in ignored `.sites-runtime/execution-profile.json`. When using ChatGPT Sites tooling, its configure-execution-profile helper repairs this local selection; do not commit runtime state.

Portable development sign-in is a loopback-only simulation. The production integration uses dispatch-owned authentication. Never deploy a custom development identity override.

## Schema and publishing

1. Edit `db/schema.ts` and run `npm run db:generate` for a new schema change.
2. Review generated SQL and commit the migration and its metadata. Applied migration history is immutable.
3. Apply pending migrations to the local database with the documented local Wrangler command.
4. Run checks and build.
5. Publish through Sites with the existing project ID and private audience. Sites applies production migrations and binds D1/R2.
6. Confirm the deployment result and exercise the app with an authenticated account.

The GitHub repository is the public source project. It contains source and configuration, not the live database. GitHub CI validates changes; production publishing is a separate Sites operation.

## Backups

Use Settings → Download backup for JSON records, then download each original image/video from the media list. Store these together in a secure directory. A JSON-only backup is not a complete media backup.

Restore is a deliberate full replacement of the current account workspace. The server validates all records and media ownership before accepting it. It supports the same account and retained media, not cross-account migration. Download the current data before restoring. Restore and most removal operations can be undone during the same browser session; this is not durable version history.

## Troubleshooting

- **401:** sign in to the same Site with the intended ChatGPT account.
- **409:** another device saved a newer revision. Copy unsaved form text, close the form, refresh from the cloud and reapply the changes.
- **400:** check the named invalid field/relationship. No workspace change was committed.
- **Upload limit:** images are 10 MiB, video 100 MiB, retained media inventory approximately 1 GiB per account. Compress externally or contact the maintainer; there is no video transcoding or permanent media-cleanup UI yet.
- **Network/storage error:** keep the form open, restore connectivity and retry. The app never reports a failed write as saved and does not silently fall back to browser-only storage.
- **MOV does not play:** export a browser-compatible H.264 MP4. File format support does not guarantee every embedded codec plays on every device.

Check Sites deployment/Worker logs for server errors. Avoid logging private records or credentials. The account-private pilot is not ready for unrestricted public multi-user access.
