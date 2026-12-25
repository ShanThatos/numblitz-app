-- Emails to the owner: a morning update, or a question. At most one for each day in Texas.
-- To send one, insert it with `returning id`, then call the Edge Function `tell-owner` (in
-- numblitz-server) with `?id=`. The owner's address is the Vault secret `owner_email`, never in git.
-- To undo: drop the function and the table, and delete the secret.

create table public.owner_mail (
  id uuid primary key default gen_random_uuid(),
  day date not null unique default (now() at time zone 'America/Chicago')::date,
  subject text not null check (char_length(subject) between 1 and 150),
  body text not null check (char_length(body) between 1 and 10000),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

-- No rules, so only the service key gets in.
alter table public.owner_mail enable row level security;
revoke all on public.owner_mail from anon, authenticated;

-- An email that still has to go out, with the address. Nothing for one that was sent, or that is
-- older than the day for which the mail service refuses to send the same email twice.
create function public.owner_mail_to_send(mail_id uuid)
returns table (address text, subject text, body text)
language sql stable security definer set search_path = ''
as $$
  select secret.decrypted_secret, mail.subject, mail.body
  from public.owner_mail mail
  join vault.decrypted_secrets secret on secret.name = 'owner_email'
  where mail.id = mail_id
    and mail.sent_at is null
    and mail.created_at > now() - interval '23 hours';
$$;
revoke all on function public.owner_mail_to_send(uuid) from public, anon, authenticated;
grant execute on function public.owner_mail_to_send(uuid) to service_role;
