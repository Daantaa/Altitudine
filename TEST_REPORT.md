# Verification report

Local Windows workspace, Node 24.12.0, npm 11.6.2, Next.js 16.5.1. No live Supabase project was configured.

| Check | Result |
| --- | --- |
| Dependency resolution | Installed dependencies and generated npm lockfile. The sandbox blocked installer subprocesses. Dev dependencies were installed with --ignore-scripts. A separate clean npm ci on a normal host remains recommended. |
| TypeScript strict | Passed, tsc --noEmit exited 0. |
| ESLint | Passed, eslint . exited 0. |
| Node tests | 3 test groups passed, 0 failed. A module-type detection warning was emitted for direct TypeScript imports. |
| Database | All four migrations executed on PGlite with btree_gist and minimal auth.users, auth.uid, roles and Storage stub tables. Generated types from that schema. |
| Production build | Passed, next build --webpack. Started next start on 127.0.0.1 port 3000. |
| HTTP | Passed tests/http.mjs on final build. Six public pages, 14 protected routes and callback with no code. Protected requests showed redirects. Optimized hero image responded 200 in an earlier production run. |
| Browser | Blocked. Playwright worker creation failed with spawn EPERM. Independent launches of installed Edge, Chrome, downloaded Chromium headless shell and Firefox terminated before browser interaction. No mobile, keyboard, link/back/forward or visual verification claimed. |
| Two concurrent PostgreSQL sessions | Blocked. No Docker or psql on PATH. An isolated native PostgreSQL binary failed to start with Windows access denied. PGlite tests exercise the actual exclusion constraint sequentially. tests/race.mjs requires a disposable local multi-session database. |
| Hosted integration | Unverified. No real signup, confirmation email, password recovery, JWT exchange, Storage policies or signed-in browser session was exercised. No remote migration, GitHub push or deployment. |

The npm scripts are defined in package.json. This sandbox returned -4048 on npm script process launch. Successful checks used equivalent direct invocations.

```sh
node node_modules/typescript/bin/tsc --noEmit
node node_modules/eslint/bin/eslint.js .
node --test --test-isolation=none tests/*.test.mjs
node node_modules/next/dist/bin/next build --webpack
node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3000
```

## Evidence and limits

The database test creates synthetic identities in memory, exercises the profile trigger before confirmation, forged admin metadata, phone persistence, age rejection, anonymous restrictions, role elevation attempts and isolation of other customers' records. It tests invalid times, unavailable inventory, unauthorized price edits, wrong quotes, conflicting, adjacent and different-drone bookings, cancellation and rejection release, fractional rounding and price snapshots. It covers failed, missing and corrected inspections, invalid transitions, time gates, an overdue handover, return, inspection history and status history. Owner-only fixture updates simulate time passing. The SQL tests do not emulate GoTrue, HTTP PostgREST or actual Storage file serving.

The domain tests cover MD phone normalization, age, currency, invalid periods, spring and autumn DST and elapsed time. The transition test accommodates different time-zone database releases by identifying the invalid local hour within the transition window and checking actual elapsed seconds.

Warm HTTP measurements use the median of 10 sequential full HTML requests per route from Node on loopback after a warm-up, production server, no database connection.

| Route | Median |
| --- | ---: |
| / | 7.2 ms |
| /drone | 14.6 ms |
| /autentificare | 17.8 ms |

These timings exclude email, Supabase, inter-region traffic, browser painting, client routing and development compilation. Repeat with real credentials using browser performance tools before drawing conclusions about customer navigation.

## Acceptance checks still needed

1. Follow SETUP.md. Register using a valid real +373 number. While the email is unconfirmed, query the profile with the owner SQL below. Confirm exactly one row, customer role, normalized phone and all required fields.
2. Confirm in the same browser. Log out and back in. Change the phone using a national number, reload and compare with the same SQL. Test expired links, password recovery and a second customer. Verify anonymous, customer and admin API permissions with actual session JWTs.
3. Bootstrap the admin. Create, edit and deactivate a test drone and pickup point. Exercise public image upload, invalid input, sorting, deletion and cleanup. Confirm active resources are visible and inactive resources cannot be booked.
4. Run tests/race.mjs locally. Repeat through two signed-in browsers. Verify price edits, checklist correction and physical return on a real scheduled interval. Inspect history and chart changes.
5. Run the desktop and mobile Playwright projects with confirmed test accounts. Check focus, native date controls, screen-reader labels, menu behavior, browser history, image gallery, confirmation dialogs, error recovery and horizontal scrolling. Profile actual browser and database timings.

```sql
select id, first_name, last_name, birth_date, phone, role
from public.profiles where id = '<AUTH_USER_UUID>'::uuid;
```