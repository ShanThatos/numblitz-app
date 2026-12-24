<div align="center">
  <img src="assets/images/icon-rounded.png" width="96" alt="NumBlitz icon">
  <h1>NumBlitz</h1>
  <p>Learn mental math tricks, then practice them on endless generated problems.</p>
  <p>
    <a href="https://numblitz.shanthatos.dev"><b>Website</b></a> ·
    <a href="https://apps.apple.com/us/app/numblitz/id6737863219"><b>App Store</b></a>
  </p>
</div>

<table>
  <tr>
    <td><img src="docs/practice.png" alt="Trick categories, such as Memorization and Fraction Strategies"></td>
    <td><img src="docs/trick.png" alt="Step-by-step explanation of multiplying mixed numbers"></td>
    <td><img src="docs/quiz.png" alt="Quiz question with boxes for a mixed number answer"></td>
    <td><img src="docs/results.png" alt="Quiz results with a score of 95 percent"></td>
  </tr>
  <tr align="center">
    <td>Pick a topic</td>
    <td>Learn the trick</td>
    <td>Beat the clock</td>
    <td>Review every answer</td>
  </tr>
</table>

NumBlitz is for students preparing for number sense contests, where every problem is solved without scratch work, and for anyone who wants to be faster at mental math. One TypeScript codebase builds both the iOS app and the website.

## Features

- **More than 40 tricks** in seven categories, from multiplying by 11 to adding in other bases. Each has a written explanation with worked examples.
- **Endless practice.** Every quiz is 20 new problems in 5 minutes, generated to fit the trick being practiced.
- **An answer pad made for math**, with separate boxes for whole numbers, numerators and denominators. A physical keyboard works too.
- **Progress tracking** for signed-in users: best scores, quiz history, completion and average score.
- **Search and a trick of the day** to find something new to learn.

![Fraction tricks on the website, each with a difficulty label](docs/website.png)

## How it works

```mermaid
flowchart LR
    app["iOS app and website<br>(this repo)"]
    db[("Supabase<br>tricks, scores, sign-in")]
    gen["Problem generator<br>Supabase Edge Function"]
    pi["Backup generator<br>Raspberry Pi"]

    app -->|"tricks, scores, generator address"| db
    app -->|"20 new problems"| gen
    app -.->|"if the main one is down"| pi
```

- **Tricks are data.** Each trick is a database row holding its explanation and a short program, in a small language made for NumBlitz, that describes its problems. A new trick needs no app release.
- **Problems are generated on a server.** The app receives finished questions and answers as LaTeX. The production generator is a private TypeScript function. The original Python engine is public in [numblitz-server](https://github.com/ShanThatos/numblitz-server) and still runs as the backup.
- **The app looks up the generator's address** when it runs, so problems can move to another server without an update from the App Store.
- **Math looks the same everywhere.** KaTeX and Quill render questions and explanations in a web view on iOS and an iframe on the website, behind one shared component.

## Built with

| Area | Tools |
|---|---|
| App | React Native, Expo, Expo Router, TypeScript |
| Styling | NativeWind (Tailwind CSS) |
| Data | Supabase (Postgres, sign-in, Edge Functions), TanStack Query |
| Math display | KaTeX, Quill |
| Quality | Jest, React Native Testing Library, ESLint, GitHub Actions |
| Hosting | EAS Hosting behind Cloudflare, App Store |

## Run it locally

You need Node.js 22.

```bash
npm ci
export EXPO_PUBLIC_SUPABASE_API_URL="$(node -p "require('./eas.json').build.production.env.EXPO_PUBLIC_SUPABASE_API_URL")"
export EXPO_PUBLIC_SUPABASE_API_KEY="$(node -p "require('./eas.json').build.production.env.EXPO_PUBLIC_SUPABASE_API_KEY")"
export EXPO_PUBLIC_BASE_URL=https://numblitz.shanthatos.dev
npx expo start --web
```

This uses the live database. The key is the public one that ships inside the app.

Checks, which also run on every pull request:

```bash
npm run typecheck
npm run lint
npm test
```

| Folder | Contents |
|---|---|
| `app/` | Pages. Each file is a route |
| `components/` | Screens, quiz parts and shared UI |
| `api/` | Database and problem generator requests |
| `lib/` | Answer checking, math pages and helpers |
| `supabase/migrations/` | Database changes |
| `tests/` | Jest tests |

## Related projects

- [numblitz-server](https://github.com/ShanThatos/numblitz-server): the original problem engine and its trick language
- [PiCtrl](https://github.com/ShanThatos/pictrl): deploys the backup server to a Raspberry Pi

## Credits

Created by [Shanth Koka](https://github.com/ShanThatos), who designed and built the app, the tricks and the problem engine. The iOS app launched in November 2024. Since December 2026, Shanth has developed it with [Claude](https://claude.com/claude-code), whose work includes the automated tests, the Expo SDK 58 upgrade and the TypeScript version of the generator.
