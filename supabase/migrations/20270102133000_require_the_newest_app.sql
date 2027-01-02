-- Every version becomes the oldest one that may be used, once the App Store has had it for a day (the owner's
-- wish, January 2, 2027: no old versions to look after). An hourly job asks Apple and does it by itself. The day
-- is there because not every phone is offered a new version at once, and nobody may be asked for one they can't
-- get yet. If Apple goes back to an older version, so does this.
--
--   To let every version in again:  update private.oldest_app set is_automatic = false, version = null;
--   To go on:                       update private.oldest_app set is_automatic = true;
--
-- To undo: select cron.unschedule('require-newest-app'); and the first line above.

alter table private.oldest_app add column is_automatic boolean not null default true;

create function private.app_store_version()
returns table (version text, ios text, released_at timestamptz)
language plpgsql set search_path = ''
as $$
declare
  answer extensions.http_response;
begin
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '20000');
  -- The end of the address keeps Apple from sending an old copy.
  answer := extensions.http_get(
    'https://itunes.apple.com/lookup?id=6737863219&at=' || extract(epoch from clock_timestamp())::bigint
  );
  if answer.status <> 200 then
    return;
  end if;
  return query
    select app ->> 'version', app ->> 'minimumOsVersion', (app ->> 'currentVersionReleaseDate')::timestamptz
    from jsonb_array_elements(answer.content::jsonb -> 'results') app
    where app ->> 'version' is not null;
end;
$$;
revoke all on function private.app_store_version() from public;

create or replace function private.check_oldest_app()
returns trigger
language plpgsql set search_path = ''
as $$
declare
  app record;
begin
  if new.version is null then
    new.ios := null;
    return new;
  end if;
  select * into app from private.app_store_version();
  if app.version is null then
    raise exception 'The App Store did not say which version it has';
  end if;
  if string_to_array(new.version, '.')::integer[] > string_to_array(app.version, '.')::integer[] then
    raise exception 'The App Store only has version %', app.version;
  end if;
  -- An older one may be asked for at any time, because this one is newer than that.
  if new.version = app.version and app.released_at > now() - interval '1 day' then
    raise exception 'Version % is in the App Store for less than a day', app.version;
  end if;
  new.ios := app.ios;
  return new;
end;
$$;

create function private.require_newest_app()
returns void
language sql set search_path = ''
as $$
  update private.oldest_app oldest set version = app.version
  from private.app_store_version() app
  where oldest.is_automatic and oldest.version is distinct from app.version
    and app.released_at <= now() - interval '1 day';
$$;
revoke all on function private.require_newest_app() from public;

select cron.schedule('require-newest-app', '40 * * * *', 'select private.require_newest_app()');
select private.require_newest_app();
