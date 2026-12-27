-- What is left to spend on the tutor's AI model, read every hour. The daily check looks at it:
--   select * from private.tutor_credit order by day desc limit 7;
-- To undo: select cron.unschedule('tutor-credit'); then drop the procedure and the table.

create table private.tutor_credit (
  -- In Texas. Each day keeps its last reading.
  day date primary key,
  dollars_left numeric not null,
  -- Since the beginning.
  dollars_spent numeric not null,
  read_at timestamptz not null default now()
);
revoke all on private.tutor_credit from public, anon, authenticated;

create procedure private.read_tutor_credit()
language plpgsql
as $$
declare
  pass uuid;
  answer extensions.http_response;
begin
  delete from private.tutor_passes where made_at < now() - interval '1 day';
  insert into private.tutor_passes default values returning id into pass;
  -- So that the Edge Function can see the pass.
  commit;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '20000');
  answer := extensions.http((
    'GET', 'https://uhfwvrttwkpkezltxzpv.supabase.co/functions/v1/tutor/credit',
    array[extensions.http_header('x-tutor-pass', pass::text)], null, null
  )::extensions.http_request);
  delete from private.tutor_passes where id = pass;
  if answer.status <> 200 then
    raise warning 'the tutor''s credit can''t be read: % %', answer.status, answer.content;
    return;
  end if;
  insert into private.tutor_credit as today (day, dollars_left, dollars_spent)
  select (now() at time zone 'America/Chicago')::date,
    (answer.content::jsonb ->> 'left')::numeric, (answer.content::jsonb ->> 'spent')::numeric
  on conflict (day) do update
    set dollars_left = excluded.dollars_left, dollars_spent = excluded.dollars_spent, read_at = now();
end;
$$;

select cron.schedule('tutor-credit', '52 * * * *', 'call private.read_tutor_credit()');
