# The test copy

A second NumBlitz where anyone can sign in and pay with made-up cards. Real accounts, families and money are never in it.

- Website: https://numblitz--test.expo.app
- Database: the Supabase branch `test-copy`, project `pflapmosecjnqxlnxpod`
- Stripe: the same sandbox as before, always with a test key

It costs about 1.3 cents an hour while it is on. **Pause it after testing**: open [its settings](https://supabase.com/dashboard/project/pflapmosecjnqxlnxpod/settings/general) and press "Pause branch". Paused, it can be resumed for one year. After that, make it again as below.

## Using it

1. Resume the branch on [its page](https://supabase.com/dashboard/project/pflapmosecjnqxlnxpod), and wait a few minutes.
2. Sign in on the website with any made-up address, such as `ann@example.com`, and an email code. No emails are sent: the code is always `000000`. Google and Apple don't work there.
3. Pay on `/membership` with the card 4242 4242 4242 4242, any later date and any CVC. Everyone there is a tester and an owner.

To let a month pass, sign in and call the function `test-clock`, before paying for the first time. Each account changes only its own payments. `POST` one of these:

- `{ "do": "start" }` before paying: the payments then follow a clock of their own.
- `{ "do": "card", "works": false }`: the next payments are refused, or work again with `true`.
- `{ "do": "pass", "days": 32 }`: time passes, and Stripe does what is due.

To try a change:

- Website: run the Expo workflow `deploy-test-web.yml` on your branch.
- Functions: deploy them to the branch's project, never to the live one by mistake. `contest` there is `supabase/test-copy/contest.ts` in `numblitz-server`.

## What is different

- Problems come from the live server, so the private code of the tricks isn't copied. Practice tests, printed tests, competitions and search don't work there.
- No database jobs run, so late payments are only looked at when you call `POST /membership/chores`.
- No job repairs Stripe's messages either. After resuming the branch, call `POST /membership/chores` once: it makes the webhook again if Stripe turned it off during the pause.

## Making it again

Supabase can't rebuild the tables from the live history, which starts partway. So:

1. Run `snapshot.sql` on the live database, and put its result below the first lines of `schema.sql`, if the tables changed.
2. Make the branch. It costs money, so Supabase asks the owner.
3. Run `schema.sql` on the new branch, then `seed.sql` with the live public key in place of `:key`.
4. Deploy `contest`, `membership` and `test-clock` there.
5. The owner pastes Stripe's test key as the function secret `STRIPE_SECRET_KEY`.
6. Put the branch's address and public key in `website.env`, and run `deploy-test-web.yml`.
