-- Problems now come from the private `problems` Edge Function. The Raspberry Pi stays as a backup.
-- The app asks this function where to get problems, so installed apps move without an update.
create or replace function public.get_numblitz_server()
returns text
language plpgsql
as $function$
  declare
    servers text[] := array[
      'https://uhfwvrttwkpkezltxzpv.supabase.co/functions/v1/problems',
      'https://numblitz00.shanthatos.dev/api'
    ];
    server text;
    valid boolean;
  begin
    foreach server in array servers
    loop
      begin
        valid := false;
        select status = 200 into valid from http_get(server);
      exception
        when sqlstate 'XX000' then
          valid := false;
      end;
      if valid then
        return server;
      end if;
    end loop;

    return '';
  end;
$function$;
