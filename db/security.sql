-- Praxis production hardening for the `kv` table (Supabase).
--
-- Why this file exists: `kv` is not "some app data". It holds session records
-- (`sessions/<sha256>`), per-student progress and notes, poll answers, login
-- stamps, and the password hashes of every account that registered or changed a
-- password (`users/<key>`). Supabase's Data API exposes every table in the
-- `public` schema over HTTPS to anyone holding the project URL. Row-Level
-- Security was off, so that API could read, write and delete all of it with no
-- credentials at all.
--
-- Why enabling this is safe here: the application never uses the Data API. It
-- talks to Postgres directly with `pg` (see server/vercel/kv.js) over
-- DATABASE_POSTGRES_URL, as the table owner. RLS does not apply to a table's
-- owner or to a BYPASSRLS role, so the app's own queries are unaffected and
-- only the public Data API path is removed.
--
-- Deliberately NOT used: `FORCE ROW LEVEL SECURITY`. That applies RLS to the
-- owner as well, and the app would immediately lose access to its own table.
--
-- Deliberately no CREATE POLICY: with RLS on and no policy, the default is
-- deny, which is the intent. Granting anything back would re-open the path this
-- file closes.
--
-- Run with `npm run db:secure -- --apply`, which checks the connecting role
-- before touching anything and verifies the result afterwards. It also runs
-- fine pasted into the Supabase SQL editor.

ALTER TABLE public.kv ENABLE ROW LEVEL SECURITY;

-- RLS already blocks these roles, but removing the grants as well means the
-- table is not even addressable through the Data API, and the protection holds
-- even if someone later drops RLS by hand.
REVOKE ALL ON TABLE public.kv FROM anon;
REVOKE ALL ON TABLE public.kv FROM authenticated;

-- PUBLIC has no table privileges by default; stated so the intent is explicit
-- and a future default-privilege change does not silently re-open it.
REVOKE ALL ON TABLE public.kv FROM PUBLIC;
