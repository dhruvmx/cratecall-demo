# Hosted notebook

The gh-pages branch serves the compiled dist directory. The notebook Edge Function uses Supabase Postgres. Apply the migration in supabase/migrations and deploy supabase/functions/notebook/index.ts as notebook. The gateway JWT check is off because the handler validates a random 256-bit bearer key in x-crate-key. Set the allowed origin in the function and the endpoint and hostname in backup.mjs when changing hosts. Keep service credentials in the backend runtime.

GET returns a snapshot. PUT validates counts, reserve constraints and return totals. Updates and deletes compare revisions and return 409 for stale writes. Clients have no direct database permissions. The database function limits requests to 90 per minute per client hash. Keep snapshots below 1 MiB and 3,000 rows of each type.

Backups are manual. Coordinate edits on one device at a time. The key grants full access. Keep it safe before clearing browser data. Browser storage is shared across projects on the same origin and the server stores readable snapshots. Use nonsensitive depot codes only. There is no recovery service for lost keys.

Local mode uses an HTTP-only cookie and SQLite through Express. It binds to localhost by default. Serve only the build directory.

## Verification

Set API to the local /api/book URL or the remote notebook function URL and run npm test. This checks isolation, validation, stale writes, round-trip reads and deletion using synthetic data. Set SITE to the deployed root URL with its trailing slash and run node checks-ui.cjs for the desktop, mobile, offline and cross-browser checks.
