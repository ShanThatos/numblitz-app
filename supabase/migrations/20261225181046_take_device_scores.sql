-- Without an account, the best score of each trick stays on the device. A brand-new account takes
-- them over, so that no progress is lost by signing up. An account that was used before never does:
-- on a shared device they could be someone else's.
--
-- To undo: make the view read only 'practice_quiz' again, then
--   drop function public.take_device_scores(jsonb);
-- and delete the scores of the type 'device_quiz'.

-- `best` has a score for each trick's id. Gives whether the account is new and took them.
create function public.take_device_scores(best jsonb) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  account uuid := (select auth.uid());
begin
  -- New means: this is the first time anyone signed in to it.
  if account is null or jsonb_typeof(best) is distinct from 'object' or not exists (
    select from auth.users
    where id = account and last_sign_in_at < created_at + interval '5 minutes'
  ) then
    return false;
  end if;
  -- Only the score is known, not the problems, so these are not in the list of quizzes.
  insert into public.scores (user_id, model_id, type, result)
  select account, trick.id, 'device_quiz', json_build_object('score', one.score::numeric)
  from jsonb_each_text(best) one (trick_id, score)
  join public.mathgen_models trick on trick.id::text = one.trick_id
  where one.score ~ '^(100|\d{1,2}(\.\d{1,20})?)$'
    -- The device asks again if the answer got lost.
    and not exists (
      select from public.scores
      where user_id = account and model_id = trick.id and type = 'device_quiz'
    );
  return true;
end;
$$;
revoke all on function public.take_device_scores(jsonb) from public, anon;
grant execute on function public.take_device_scores(jsonb) to authenticated;

create or replace view public.models_top_practice_quiz_scores_view
with (security_invoker = true) as
select _.user_id,
  _.model_id,
  (array_agg(_.score order by _.score desc))[:3] as topscores
from (
  select user_id, model_id, (result ->> 'score')::double precision as score
  from public.scores
  where type in ('practice_quiz', 'device_quiz')
) _
group by _.user_id, _.model_id;
