# Setup

## Local application

Use Node.js 24 LTS and npm 11, Git, and a new Supabase project you control. Run commands in the directory containing package.json. On PowerShell use npm.cmd if local script policy prevents npm.ps1.

```powershell
npm install
Copy-Item .env.example .env.local
```

For repeatable CI use `npm ci`. Copy the project's HTTPS URL and publishable key into NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Never use a secret or service-role key. Optional CONTACT_EMAIL is a verified business email for the footer. Restart Next.js after environment changes and rebuild before production testing.

## Provision a fresh project

1. Create a new project from the Supabase dashboard only after checking the selected plan and any charges. Preserve the database password privately. Use a dedicated project with the standard public schema and no competing Storage policies.
2. In SQL Editor execute each entire file once in ascending order. Run [001_schema.sql](supabase/migrations/001_schema.sql), [002_operations.sql](supabase/migrations/002_operations.sql), [003_storage.sql](supabase/migrations/003_storage.sql) and [004_stats.sql](supabase/migrations/004_stats.sql). Each file is transactional. Stop on error and inspect the failed transaction before retrying. No remote reset is needed. Keep public exposed to the Data API with RLS enabled. Confirm that btree_gist is installed.
3. In Storage verify the public drone-images bucket, file limit 5 MiB and JPEG, PNG and WebP allowlist. Only upload licensed public fleet images. Hosting request limits may be smaller than the bucket limit. Use smaller source files if necessary.
4. In Authentication enable email/password and confirmation, set the minimum password length to at least 8 and disable unneeded providers. Use the standard confirmation and recovery templates with the ConfirmationURL variable. Localize email content separately in Supabase. Configure a tested sender before public use.
5. Set Site URL to http://localhost:3000 and allow the exact redirect addresses below. The PKCE code verifier lives in the initiating browser. Open links in that browser on the same host. Do not interchange localhost and 127.0.0.1 for Auth.
   - http://localhost:3000/auth/callback
   - http://localhost:3000/auth/callback?reset=1
6. Start `npm run dev` and visit http://localhost:3000/inregistrare. Register with real adult details and an email and Moldovan phone you control. Confirm the message. Check the profile and sign out. In Authentication → Users copy this existing user's UUID.

## First admin

In the owner's SQL Editor replace the placeholder with the verified account UUID. Check the returned ID, then sign in again. Never make a role assignment from client metadata.

```sql
update public.profiles p
set role = 'admin'
from auth.users u
where p.id = u.id and u.id = '<AUTH_USER_UUID>'::uuid
  and u.email_confirmed_at is not null
returning p.id, p.role;
```

Register a second account for customer testing. In /admin/locatii create an active and permitted pickup point. In /admin/drone add one record for each physical drone, save it and upload images with alternative text. No seed is required. Use test-only inventory in a sandbox project.

## Missing profile recovery

The insert trigger runs inside the Auth transaction, before confirmation. Diagnose Auth and PostgreSQL logs without copying personal data into tickets. Verify the trigger, the account owner and the metadata. If metadata is missing or untrusted, obtain verified values privately before inserting. For an existing user with checked metadata and no profile, an owner may run the following. It never changes an existing role.

```sql
insert into public.profiles(id, first_name, last_name, phone, birth_date)
select id, trim(raw_user_meta_data->>'first_name'),
       trim(raw_user_meta_data->>'last_name'),
       raw_user_meta_data->>'phone', (raw_user_meta_data->>'birth_date')::date
from auth.users where id = '<AUTH_USER_UUID>'::uuid
on conflict (id) do nothing returning id, role;
```

If the original sign-up rolled back there is no account to repair. Fix the cause and register again. Do not use Auth dashboard user creation without complete profile metadata.

## Verification

```sh
npm run types
npm run lint
npm run typecheck
npm run test
npm run build
npm run start
```

The types script runs migrations in ephemeral PGlite with Auth and Storage stubs and inspects their public types. It generates table, enum and application RPC shapes. Maintain the RPC selection in tests/generate.mjs when adding operations. Format with `npx prettier --write src/types/database.ts`. To compare against a provisioned schema, authenticate the Supabase CLI and run `supabase gen types typescript --project-id <PROJECT_REF> --schema public` to a separate review file. Keep the Stage export if replacing generated types.

With the production server running in one terminal, run the following from a second terminal.

```sh
npx playwright install chromium
npm run e2e
node tests/http.mjs
```

HTTP checks expect a logged-out visitor on 127.0.0.1 port 3000. Playwright uses localhost. Set TEST_CUSTOMER_EMAIL, TEST_CUSTOMER_PASSWORD, TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD only in the test process environment for the optional signed-in tests. Use disposable confirmed accounts. The default suite does not send mail.

For the two-session race, use a disposable **local** Supabase PostgreSQL server with migrations, a customer and permitted inventory. Set TEST_DATABASE_URL in the shell to its local postgres connection URI with owner privileges and no query parameters. Run `node tests/race.mjs`. It checks blocking via pg_blocking_pids and expects SQLSTATE 23P01. It commits and cancels one request and keeps that history. A failed test can leave a pending booking. Do not point this test at production.

## GitHub and Vercel

After review, create an empty private GitHub repository, add its URL using `git remote add origin <YOUR_REPOSITORY_URL>` and push using `git push -u origin main` only when authorized. Import it into Vercel with the Next.js preset, Node 24 and npm run build. The project root is the directory containing package.json. Set both public variables separately per environment. Use a separate database for previews.

Before enabling production sign-ups, set Site URL to your real canonical HTTPS origin. Add both exact routes to the redirect allowlist, replacing HOST with your assigned domain.

- https://HOST/auth/callback
- https://HOST/auth/callback?reset=1

Do not allow arbitrary preview hosts. Rebuild after changes. Verify email delivery, image loading, cookies, RLS and the acceptance checklist before opening bookings. No production origin is assumed.