-- The oldest iPhone version that may still be used (the owner's wish, January 2, 2027). An older one shows only
-- "Update NumBlitz" and a button to the App Store, once nobody is in the middle of something. Only versions
-- from 1.5.1 on, with the quick update of January 2, ask for it.
--
-- Use it only when an old version really stops working: iPhones get most updates by themselves.
--   To ask for 1.6.0:  update private.oldest_app set version = '1.6.0';
--   To stop asking:    update private.oldest_app set version = null;
-- A wrong number would lock everyone out, so the first one asks Apple and refuses a version that the App Store
-- doesn't have, or has had for less than a day, because not every phone is offered a new one at once.

create table private.oldest_app (
  only_row boolean primary key default true check (only_row),
  version text check (version ~ '^\d{1,4}(\.\d{1,4}){1,2}$'),
  -- The iOS that the App Store's version needs, from Apple. A phone with an older one is left alone.
  ios text check (ios ~ '^\d+(\.\d+)*$'),
  check (version is null or ios is not null)
);
alter table private.oldest_app enable row level security;
revoke all on private.oldest_app from public, anon, authenticated;

create function private.check_oldest_app()
returns trigger
language plpgsql set search_path = ''
as $$
declare
  answer extensions.http_response;
  app jsonb;
begin
  if new.version is null then
    new.ios := null;
    return new;
  end if;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '20000');
  -- The end of the address keeps Apple from sending an old copy.
  answer := extensions.http_get(
    'https://itunes.apple.com/lookup?id=6737863219&at=' || extract(epoch from clock_timestamp())::bigint
  );
  if answer.status = 200 then
    app := answer.content::jsonb -> 'results' -> 0;
  end if;
  if app ->> 'version' is null then
    raise exception 'The App Store did not say which version it has';
  end if;
  if string_to_array(new.version, '.')::integer[] > string_to_array(app ->> 'version', '.')::integer[] then
    raise exception 'The App Store only has version %', app ->> 'version';
  end if;
  if (app ->> 'currentVersionReleaseDate')::timestamptz > now() - interval '1 day' then
    raise exception 'Version % is in the App Store for less than a day', app ->> 'version';
  end if;
  new.ios := app ->> 'minimumOsVersion';
  return new;
end;
$$;
revoke all on function private.check_oldest_app() from public;

create trigger check_oldest_app before insert or update on private.oldest_app
for each row execute function private.check_oldest_app();

insert into private.oldest_app default values;

-- No row while every version may be used.
create function public.get_oldest_app()
returns table (version text, ios text)
language sql stable security definer set search_path = ''
as $$
  select oldest.version, oldest.ios from private.oldest_app oldest where oldest.version is not null;
$$;
revoke all on function public.get_oldest_app() from public;
grant execute on function public.get_oldest_app() to anon, authenticated;
