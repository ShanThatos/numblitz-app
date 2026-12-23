-- Views need read access only. mathgen_models_view runs with its owner's rights, so its
-- write grants let anyone holding the public key change or delete tricks, and deleting a
-- trick also deletes every score saved for it.
-- To undo: grant insert, update, delete on the same views to anon, authenticated.
revoke insert, update, delete, truncate, references, trigger
  on public.mathgen_models_view,
     public.dashboard_average_scores_view,
     public.dashboard_completed_scores_view,
     public.models_top_practice_quiz_scores_view
  from anon, authenticated;

-- Names and pictures of every user were readable without signing in. The app only ever
-- reads the signed-in user's own profile.
-- To undo: alter policy "Users can view own profile." on public.profiles using (true);
alter policy "Public profiles are viewable by everyone." on public.profiles
  using ((select auth.uid()) = id);
alter policy "Public profiles are viewable by everyone." on public.profiles
  rename to "Users can view own profile.";
