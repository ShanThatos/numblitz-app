# The database

`migrations` builds the whole database from nothing. The first file is a copy of the live database of January 2, 2027, and each later change is a file of its own. Older ones are in git: `git show 67214d5:supabase/migrations/<file>`.

Git has the structure and its rules. The topics' private code, tests and the tutor's setup are in a private backup, and what belongs to people is only in the live database and Supabase's own backups.

## Building and testing it

With Docker running:

```bash
npx supabase db start    # the first time
npx supabase db reset    # builds it again from the files
npx supabase test db     # the tests in supabase/tests
```

A check on each pull request does the same. `tests/access_test.sql` lists everything that people can read, change or call. If a change opens something on purpose, add it there.

## Changing it

1. Write the migration and its test, and build the database here.
2. Apply it to the live database with the Supabase connector, which gives it a number.
3. Name the file by that number: `supabase/migrations/<number>_<name>.sql`.

A new table or function in `public` is closed to everyone but our server. Open only what people need, with row rules.

## Is the live database still the same?

Run `snapshot.sql` on the live database and on a fresh one without `seed.sql`, which stops the scheduled jobs. It only reads. The same checksum means the same tables, rules, functions, rights and jobs. It leaves out temporary copies of tables: name those `before_…`, `…_copy` or with a date at the end, and the jobs that drop them `drop-…`.

## If the live database is lost

- **Something was deleted or broken:** the owner opens [Backups](https://supabase.com/dashboard/project/uhfwvrttwkpkezltxzpv/database/backups/scheduled) and restores the last good day. What people did since then is lost, and the site is down meanwhile.
- **The project itself is gone,** and its backups with it:
  1. Make a new Supabase project and run the files of `migrations` in order.
  2. Stop its jobs until the addresses in them and in `get_numblitz_server` are those of the new project.
  3. Load the topics: `CONTENT=<backup>.json.gz psql <address> -f supabase/restore-content.sql`. `export-content.sql` makes that backup.
  4. Fill `contact`, set `private.membership_switch`, and add the Vault secret `owner_email`.
  5. Deploy the Edge Functions with their secrets, and set up sign-in with Google, Apple and email.
  6. Put the new address and key in `.env` and `eas.json`, and release the website and the app.

  Accounts, scores and memberships can't come back this way.
