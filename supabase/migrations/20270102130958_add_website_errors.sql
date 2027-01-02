create table private.website_errors (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  message text not null check (char_length(message) <= 300),
  places text not null check (char_length(places) <= 1000),
  page text not null check (char_length(page) <= 200),
  browser text not null check (char_length(browser) <= 60)
);
create index website_errors_created_at on private.website_errors (created_at);
alter table private.website_errors enable row level security;
revoke all on private.website_errors from public, anon, authenticated;

create function public.send_website_error(message text, stack text, page text, browser text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  words text := left(coalesce(send_website_error.message, ''), 2000);
  places text;
begin
  words := regexp_replace(words, '"[^"]*("|$)', '(text)', 'g');
  words := regexp_replace(words, '[^\s@]+@[^\s@]+', '(email)', 'g');
  words := regexp_replace(words, '[?#][^\s]*[=&][^\s]*', '', 'g');
  words := regexp_replace(words, '[\w-]{24,}', '(id)', 'g');
  words := regexp_replace(words, '\d[\d\s().-]{5,}\d', '(number)', 'g');
  words := left(btrim(words, E' \t\r\n'), 300);

  select string_agg(place[1], E'\n') into places
  from (
    select place
    from regexp_matches(
      left(coalesce(send_website_error.stack, ''), 20000),
      '/_expo/static/js/web/([\w.-]{1,80}\.js(?::\d{1,9}){0,2})', 'g'
    ) with ordinality as found (place, at)
    order by at
    limit 10
  ) as first_places;
  if places is null then
    return;
  end if;

  if (select count(*) from private.website_errors as e
      where e.created_at > now() - interval '1 day') >= 500
    or (select count(*) from private.website_errors as e
      where e.created_at > now() - interval '1 day' and e.message = words) >= 20
  then
    return;
  end if;

  insert into private.website_errors (message, places, page, browser)
  values (
    words,
    places,
    left(regexp_replace(
      split_part(split_part(coalesce(send_website_error.page, ''), '?', 1), '#', 1),
      '/(\d+|[0-9a-f-]{24,})(?=/|$)', '/(id)', 'g'
    ), 200),
    coalesce(substring(send_website_error.browser from '^[A-Za-z]+/\d+(?: [A-Za-z ]+)?$'), '')
  );
end;
$$;
revoke all on function public.send_website_error(text, text, text, text) from public;
grant execute on function public.send_website_error(text, text, text, text) to anon, authenticated;

select cron.schedule(
  'delete-old-website-errors',
  '27 10 * * *',
  $$delete from private.website_errors where created_at < now() - interval '30 days'$$
);
