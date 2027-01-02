# Scripts and workflows

## Made by hand, then committed

| What                                               | When                                                   | How                                                                                                                             |
| -------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `lib/figure` for the tutor on the server           | After a change in how drawings are laid out            | `npm install --no-save esbuild`, then `node scripts/bundle-figure.js ../numblitz-server/supabase/functions/tutor/app_figure.js` |
| The letters and signs that `lib/latex` draws       | After adding a character to `scripts/bundle-glyphs.js` | See below                                                                                                                       |
| `public/preview.png`, the picture of link previews | After a change in `scripts/preview.html`               | `npx playwright screenshot --viewport-size=1200,630 file://$PWD/scripts/preview.html public/preview.png`                        |
| Explanations of topics                             | See `content/lessons/README.md`                        | `node scripts/lessons.js` checks all, `node scripts/lessons.js new.sql <name>` writes a migration                               |

The letters need a computer with the Liberation 2 fonts:

```bash
curl -LO https://mirrors.ctan.org/fonts/firamath/FiraMath-Regular.otf
curl -LO https://mirrors.ctan.org/fonts/stix2-otf/STIXTwoMath-Regular.otf
npm install --no-save opentype.js
node scripts/bundle-glyphs.js FiraMath-Regular.otf STIXTwoMath-Regular.otf /usr/share/fonts/truetype/liberation
```

## Classes that iPhones ignore

`npm run lint` also runs `node scripts/check-styles.js`. NativeWind leaves out some of Tailwind's variants in the app without an error, such as `group-aria-checked:`, and this names them. `chosen:` and `focus-inside:` in `global.css` work in both.

## Checking the live site

`node scripts/healthcheck.js [group 0-4]` uses the site the way a visitor would, and never signs in or saves. It needs Playwright with Chromium, which isn't a dependency of this repo. `SITE=http://localhost:8081` in front checks a build before its release. It prints one line for each check and exits 1 if anything failed. BLOCKED means that this machine's network refused the address, so nothing was learned.

The tricks are in 5 groups, one for each day. The problems of today's group are printed so that someone can work out their answers independently.

## The iPhone test

`node scripts/ios/test.js <simulator id> <folder for pictures>` uses the app on a simulator the way a learner would. The workflow `ios.yml` builds the app with `EXPO_PUBLIC_SUPABASE_API_URL=http://localhost:4010` and runs it. `backend.js` answers there: it passes tricks and problems through from production, and makes up everything about accounts.

- `--part=1` or `--part=2` runs half of the checks, so that two Macs can share them.
- `--only="search|dark"` runs the checks whose names match. Some need what an earlier one did: from "sign in" to "delete the account", from "a family signs up" to "delete the account with a parent's code", and the last five about updates.
- `--only="every topic"` opens each page, which takes about 30 minutes.
- `--time-limit` also lets a quiz run out of time, which takes 5 minutes.

## The free samples

`lib/print/samples/*.json` are the same for everyone, and their solutions don't follow later corrections of a trick, so make them again after a large change:

1. A member's `POST /contest/prints` with `{ "subject": "math", "level": "elementary" }` makes a test, and with `{ "topics": [{ "name": "squares", "count": 5 }] }` a custom quiz.
2. `GET /contest/prints?id=…` gives it with its solutions. Save that as `answer.json`.
3. `node scripts/print-sample.js answer.json` writes the sample and prints a number for `tests/print.test.ts`.
4. Read the whole PDF, and choose the questions in `lib/site/testPages.ts` again.

## Telling Bing

`node scripts/tell-bing.js seen.json` sends the pages that changed and writes what each page says now. With `--dry` it only prints them. Without the file, every page counts as new. The workflow `tell-bing.yml` runs it once a day.

## Errors on the website

`select message, places, page, browser, created_at from private.website_errors order by id desc` lists them. A place such as `entry-abc.js:12:345` names the built file. Check out the commit that was live then, run `npm ci`, and `node scripts/website-errors.js entry-abc.js:12:345` prints the file and line in our code.

## Expo workflows

All of them run only when started by hand.

| Workflow                     | What it does                                                                                                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `deploy-web.yml`             | From `main` the website goes live, once the checks on GitHub passed and its pages answered every time on Expo's servers. From any other branch it makes a preview at its own address |
| `undo-web.yml`               | Puts an older website back in a minute. Write its `DEPLOYMENT` into the file on a branch and run that. Each run of `deploy-web.yml` names its own as the output `deployment`         |
| `deploy-test-web.yml`        | Puts the branch on the test website, connected to the test copy of the database: see `supabase/test-copy/README.md`                                                                  |
| `update-app.yml`             | From `main` it sends today's code to installed iPhone apps. From any other branch it only checks that it could. It refuses when the change needs a new App Store version             |
| `update-app-from-branch.yml` | Sends the branch it runs on, for when `main` got other app code after the whole `iOS app` workflow passed. The branch must have exactly the tested app code                          |
| `undo-app-update.yml`        | Puts installed iPhone apps back on the code of their App Store version                                                                                                               |
| `renew-ios-signing.yml`      | Renews Apple's distribution certificate, which lasts one year. Expo's unattended builds don't                                                                                        |
| `ios-app-store.yml`          | Shows what App Store Connect holds. Its values, which are never merged, make it do more                                                                                              |

The values of `ios-app-store.yml`:

- `SUBMIT_VERSION` and `SUBMIT_BUILD` send that build to Apple's review. A version that still waits for its review is withdrawn for it.
- `SUBMIT_NOTE` is the id of our note to the reviewers, which works once: a row of `private.review_notes`.
- `SUBMIT_MEMBERSHIP` set to "1" has the subscription reviewed too. The version then waits after its approval until someone releases it.
- `RELEASE` set to an approved version, such as "1.4.0", releases it. Only the account holder can take the approved subscription off sale.
- `PROMOTE` set to "1" changes the promotional text of the live version, and of one that waits for its review.
