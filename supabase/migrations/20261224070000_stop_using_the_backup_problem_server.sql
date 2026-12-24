-- The Raspberry Pi that was the backup problem server is being unplugged.
-- The address no longer depends on a test request: with one server there is nothing
-- to fall back to, and a failed test would only stop apps from trying it themselves.
create or replace function public.get_numblitz_server()
returns text
language sql
stable
as $function$
  select 'https://uhfwvrttwkpkezltxzpv.supabase.co/functions/v1/problems';
$function$;
