-- Signed-out visitors (anon) could write to these tables as far as the grants went, and only the
-- row rules stopped them. Now both do. What they read stays the same, and so does everything for
-- people who are signed in: no app has ever written here without an account.
--
-- To undo:
--   grant insert, update, delete, truncate, references, trigger
--     on public.mathgen_models, public.mathgen_categories, public.profiles, public.scores to anon;
--   grant usage, update on sequence public.mathgen_models_id_seq,
--     public.mathgen_categories_id_seq, public.scores_id_seq to anon;
revoke insert, update, delete, truncate, references, trigger
  on public.mathgen_models, public.mathgen_categories, public.profiles, public.scores
  from anon;

-- The counters that number new rows.
revoke usage, update
  on sequence public.mathgen_models_id_seq, public.mathgen_categories_id_seq, public.scores_id_seq
  from anon;

-- Stops here, and changes nothing, if a signed-out visitor could still write to any table.
do $$
begin
  if exists (
    select from pg_class c
    cross join lateral aclexplode(c.relacl) a
    where c.relnamespace = 'public'::regnamespace
      and a.grantee in (0, 'anon'::regrole)
      and a.privilege_type <> 'SELECT'
  ) then
    raise exception 'anon can still write to a public table';
  end if;
end $$;
