-- What a test copy starts with. Everything here is made up, or public on the live site.
-- `:key` is the public key of the live site, from `.env`.

insert into private.membership_switch default values;
insert into private.competition_mail_switch default values;
insert into public.contact (name, address, phone, email)
values ('Test Person', '1 Test Street, Houston, TX 77001', '555-0100', 'test@example.com');

-- The tricks as anyone can see them. Their problems come from the live server, because
-- `get_numblitz_server` still names it: the private code of the tricks stays there.
do $$
declare
  live constant text := 'https://uhfwvrttwkpkezltxzpv.supabase.co/rest/v1/';
  key constant text := ':key';
  families jsonb;
  categories jsonb;
  models jsonb;
  tricks jsonb;
begin
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '30000');
  select content::jsonb into strict families
    from extensions.http_get(live || 'trick_families?select=*&apikey=' || key) where status = 200;
  select content::jsonb into strict categories
    from extensions.http_get(live || 'mathgen_categories?select=*&apikey=' || key) where status = 200;
  select content::jsonb into strict models
    from extensions.http_get(live || 'mathgen_models_view?select=*&apikey=' || key) where status = 200;
  select content::jsonb into strict tricks
    from extensions.http_get(live || 'tricks_view?select=*&apikey=' || key) where status = 200;

  insert into public.trick_families
    select * from jsonb_populate_recordset(null::public.trick_families, families);
  insert into public.mathgen_categories
    select * from jsonb_populate_recordset(null::public.mathgen_categories, categories);
  insert into public.mathgen_models (id, created_at, name, category_name, display_name,
      display_image, difficulty, explanation, "order", hidden)
    select id, created_at, name, category_name, display_name,
      display_image, difficulty, explanation, "order", false
    from jsonb_populate_recordset(null::public.mathgen_models, models);
  insert into public.trick_pages (model_id, family, "order", title, example, typing, page, lesson)
    select (trick ->> 'id')::bigint, trick ->> 'family', (trick ->> 'order')::integer,
      trick ->> 'title', trick ->> 'example', trick -> 'typing', trick -> 'page',
      nullif(trick -> 'lesson', 'null')
    from jsonb_array_elements(tricks) trick;
end;
$$;

-- Everyone who makes an account here may try the membership and give it to others.
create function private.add_tester() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update private.membership_switch
  set testers = array_append(testers, new.id), owners = array_append(owners, new.id);
  return new;
end;
$$;
create trigger add_tester after insert on auth.users
  for each row execute function private.add_tester();
