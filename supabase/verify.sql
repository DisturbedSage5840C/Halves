-- Halves: read-only check that every migration so far is applied.
-- Paste this whole file into the Supabase SQL editor and run it. It returns a
-- single row; every column should be true. It changes nothing.
--
-- Add a block of columns here whenever a new migration is added. The final
-- all_ok column covers every column automatically.

with
  tables as (
    select c.relname, c.relrowsecurity
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
  ),
  claim as (
    select p.oid, p.prosrc, p.prosecdef, p.proconfig, p.prorettype
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'claim_seat'
      and pg_get_function_identity_arguments(p.oid) = 'p_code text, p_token_hash text'
  ),
  bucket as (
    select * from storage.buckets where id = 'frames'
  ),
  checks as (
    select
      -- 0001: tables exist and row level security is on for each of them.
      (select count(*) = 4 from tables
         where relname in ('sessions', 'seats', 'frames', 'reports'))
        as t0001_four_tables,
      (select coalesce(bool_and(relrowsecurity), false) from tables
         where relname in ('sessions', 'seats', 'frames', 'reports'))
        as t0001_rls_on,
      -- 0001: no policies, so the browser (anon or authenticated) reaches nothing.
      (select count(*) = 0 from pg_policies
         where schemaname = 'public'
           and tablename in ('sessions', 'seats', 'frames', 'reports'))
        as t0001_no_table_policies,
      (select count(*) = 0 from pg_policies
         where schemaname = 'storage' and tablename = 'objects'
           and (coalesce(qual, '') || coalesce(with_check, '')) like '%frames%')
        as t0001_no_frames_storage_policy,
      (select count(*) = 2 from pg_indexes
         where schemaname = 'public'
           and indexname in ('sessions_expires_at_idx', 'frames_session_idx'))
        as t0001_indexes,
      (select count(*) = 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'sessions'
           and column_name = 'kept')
        as t0001_sessions_kept_column,

      -- 0001: the frames bucket is private, JPEG only and capped at 600 KB.
      (select count(*) = 1 from bucket) as bucket_exists,
      (select coalesce(bool_and(not public), false) from bucket)
        as bucket_is_private,
      (select coalesce(bool_and(file_size_limit = 614400), false) from bucket)
        as bucket_limit_600kb,
      (select coalesce(
         bool_and(allowed_mime_types = array['image/jpeg']::text[]), false)
         from bucket)
        as bucket_jpeg_only,

      -- 0001: claim_seat exists, returns int, runs as the caller with a fixed
      -- search path, and only the service role may call it.
      (select count(*) = 1 from claim) as claim_seat_exists,
      (select coalesce(bool_and(prorettype = 'int4'::regtype and not prosecdef), false)
         from claim)
        as claim_seat_invoker_returns_int,
      (select coalesce(bool_and(proconfig @> array['search_path=public']), false)
         from claim)
        as claim_seat_search_path_fixed,
      (select coalesce(bool_and(has_function_privilege('service_role', oid, 'execute')), false)
         from claim)
        as claim_seat_service_role_can_run,
      (select coalesce(
         bool_and(
           not has_function_privilege('anon', oid, 'execute')
           and not has_function_privilege('authenticated', oid, 'execute')
           and not exists (
             select 1
             from pg_proc p,
                  aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
             where p.oid = claim.oid and a.grantee = 0
           )
         ), false)
         from claim)
        as claim_seat_not_public,

      -- 0002: the reclaim rule is the one in the migration (guest seats only,
      -- never completed, joined more than 30 minutes ago, frames dropped).
      (select coalesce(bool_and(prosrc like '%joined_at < now() - interval ''30 minutes''%'), false)
         from claim)
        as m0002_30_minute_window,
      (select coalesce(bool_and(prosrc like '%seat_index > 0%'), false)
         from claim)
        as m0002_host_seat_excluded,
      (select coalesce(bool_and(prosrc like '%completed_at is null%'), false)
         from claim)
        as m0002_completed_seats_kept,
      (select coalesce(bool_and(prosrc like '%delete from frames%'), false)
         from claim)
        as m0002_drops_half_uploaded_frames
  )
select
  checks.*,
  (to_jsonb(checks) = (
     select jsonb_object_agg(key, true) from jsonb_each(to_jsonb(checks))
  )) as all_ok
from checks;
