-- Session invalidation after the `kv` exposure (22 Nov 2026).
--
-- Read this before running it. It logs out every tester.
--
-- Why it is necessary: a session token is stored as a bare SHA-256 of the token
-- (server/crypto.js — `hashToken` uses `createHash`, not `createHmac`). The
-- lookup is `SELECT value FROM kv WHERE key = 'sessions/<hash>'`, so an attacker
-- who could read the table could also *write* a row under a hash they chose and
-- set that cookie themselves. Whether that happened is unknowable from here.
-- Closing the Data API does not retract a token already copied out of it.
--
-- Equivalent to `npm run db:secure -- --apply --kill-sessions`, which prints the
-- count first. Use that when you have a `DATABASE_URL`; use this file when you
-- are working in the Supabase SQL editor.

-- 1. How bad is it? Roughly one row per logged-in device. If this is a large
--    number compared with your tester count, something has been writing here.
SELECT count(*) AS session_rows FROM public.kv WHERE key LIKE 'sessions/%';

-- 2. Optional: look before you leap. The value carries the account key, which is
--    enough to spot an implausible session even without the token.
SELECT key, value -> 'usernameKey' AS account, to_timestamp((value ->> 'createdAt')::bigint / 1000) AS created
  FROM public.kv
 WHERE key LIKE 'sessions/%'
 ORDER BY (value ->> 'createdAt')::bigint DESC
 LIMIT 20;

-- 3. The invalidation itself.
DELETE FROM public.kv WHERE key LIKE 'sessions/%';

-- 4. Confirm.
SELECT count(*) AS session_rows FROM public.kv WHERE key LIKE 'sessions/%';
