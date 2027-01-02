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

## Telling Bing

`node scripts/tell-bing.js seen.json` sends the pages that changed and writes what each page says now. With `--dry` it only prints them. Without the file, every page counts as new. The workflow `tell-bing.yml` runs it once a day.

## Errors on the website

`select message, places, page, browser, created_at from private.website_errors order by id desc` lists them. A place such as `entry-abc.js:12:345` names the built file. Check out the commit that was live then, run `npm ci`, and `node scripts/website-errors.js entry-abc.js:12:345` prints the file and line in our code.

## Testing the iPhone app

`.github/workflows/ios.yml` runs these. `SAME_ON_TABLET` in `test.js` names the checks that the iPad leaves out.

| Script                                                | What it does                                                                                                             |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `scripts/ios/build.sh keys`                           | Prints the names under which GitHub keeps the builds. Only a native change (Expo's fingerprint) gives `native` a new one |
| `scripts/ios/build.sh native`                         | Builds everything but our own code, which takes a Mac about 17 minutes                                                   |
| `scripts/ios/build.sh app`                            | Puts today's code into that, on any computer                                                                             |
| `node scripts/ios/simulator.js "iPhone 17" [runtime]` | Makes and starts a simulated device without the iOS services that the app doesn't need, and prints its id                |

## Expo workflows

`deploy-web.yml` runs after each merge. All others run only when started by hand.

| Workflow                     | What it does                                                                                                                                                                                                        |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `deploy-web.yml`             | From `main` the website goes live, once its pages answered every time on Expo's servers and the checks on GitHub passed (`scripts/wait-for-checks.js`). From any other branch it makes a preview at its own address |
| `undo-web.yml`               | Puts an older website back in a minute. Write its `DEPLOYMENT` into the file on a branch and run that. Each run of `deploy-web.yml` names its own as the output `deployment`                                        |
| `deploy-test-web.yml`        | Puts the branch on the test website, connected to the test copy of the database: see `supabase/test-copy/README.md`                                                                                                 |
| `update-app.yml`             | From `main` it sends today's code to installed iPhone apps. From any other branch it only checks that it could. It refuses when the change needs a new App Store version                                            |
| `update-app-from-branch.yml` | Sends the branch it runs on, for when `main` got other app code after the whole `iOS app` workflow passed. The branch must have exactly the tested app code                                                         |
| `undo-app-update.yml`        | Puts installed iPhone apps back on the code of their App Store version                                                                                                                                              |
| `renew-ios-signing.yml`      | Renews Apple's distribution certificate, which lasts one year. Expo's unattended builds don't                                                                                                                       |
| `ios-app-store.yml`          | Shows what App Store Connect holds. Its values, which are never merged, make it do more                                                                                                                             |

The values of `ios-app-store.yml`:

- `SUBMIT_VERSION` and `SUBMIT_BUILD` send that build to Apple's review. A version that still waits for its review is withdrawn for it.
- `SUBMIT_NOTE` is the id of our note to the reviewers, which works once: a row of `private.review_notes`.
- `SUBMIT_MEMBERSHIP` set to "1" has the subscription reviewed too. The version then waits after its approval until someone releases it.
- `RELEASE` set to an approved version, such as "1.4.0", releases it. Only the account holder can take the approved subscription off sale.
- `PROMOTE` set to "1" changes the promotional text of the live version, and of one that waits for its review.
