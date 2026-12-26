<div align="center">
  <img src="assets/images/icon-rounded.png" width="96" alt="NumBlitz icon">
  <h1>NumBlitz</h1>
  <p>Competition math for grades 3 to 8: learn number sense and mental math tricks, practice them on endless generated problems, and compete on Saturdays.</p>
  <p>
    <a href="https://numblitz.app"><b>Website</b></a> ·
    <a href="https://apps.apple.com/us/app/numblitz/id6737863219"><b>App Store</b></a>
  </p>
</div>

<table>
  <tr>
    <td><img src="docs/home.png" alt="Tricks in drawers, each with an example problem and a name"></td>
    <td><img src="docs/trick.png" alt="Multiplying by 11, shown digit by digit"></td>
    <td><img src="docs/quiz.png" alt="Quiz question with boxes for a mixed number answer"></td>
    <td><img src="docs/results.png" alt="Quiz results with a score of 95 percent and the one wrong digit marked"></td>
  </tr>
  <tr align="center">
    <td>Pick a trick</td>
    <td>See how it works</td>
    <td>Beat the clock</td>
    <td>Learn from mistakes</td>
  </tr>
</table>

NumBlitz is for students in grades 3 to 8 who are getting ready for math competitions: number sense, where every problem is solved without scratch work, and general math in middle school. It also helps anyone who wants to be faster at mental math. One TypeScript codebase builds both the iOS app and the website.

## Features

- **More than 60 tricks**, from multiplying by 11 to adding in other bases. Each one is drawn step by step on a worked example.
- **Search by problem.** Type 32 × 25 to see every trick that works on it, best first, and why.
- **Endless practice.** Every quiz is 20 new problems in 5 minutes, generated to fit the trick. Practice without a clock checks each answer right away.
- **An answer pad made for math**, with separate boxes for whole numbers, numerators and denominators. For tricks that work from right to left, so does typing. A physical keyboard works too.
- **Results that teach**: which digit is off, how long each question took, and a redo of only the missed ones.
- **Scores and finished tricks** for signed-in users, and a dark mode.

![Fraction tricks on the website](docs/website.png)

## How it works

```mermaid
flowchart LR
    app["iOS app and website<br>(this repo)"]
    db[("Supabase<br>tricks, scores, sign-in")]
    gen["Problem generator<br>Supabase Edge Function"]

    app -->|"tricks, scores, generator address"| db
    app -->|"20 new problems"| gen
```

- **Tricks are data.** Each trick is a set of database rows holding its explanation and a short program, in a small language made for NumBlitz, that describes its problems. A new trick needs no app release.
- **Problems are generated on a server.** The app receives finished questions and answers as LaTeX. The generator, a TypeScript function, and the original Python engine are in [numblitz-server](https://github.com/ShanThatos/numblitz-server).
- **The app looks up the generator's address** when it runs, so problems can move to another server without an update from the App Store.
- **Math is drawn by the app itself**, from the generator's LaTeX, so it is instant and looks the same on iOS and the website. KaTeX in a web view is there for formulas the app can't draw.
- **Search rules are data too.** Each trick has a private rule that says which problems it works on. The server reads what was typed and applies the rules.

## Built with

| Area         | Tools                                                        |
| ------------ | ------------------------------------------------------------ |
| App          | React Native, Expo, Expo Router, TypeScript                  |
| Styling      | NativeWind (Tailwind CSS)                                    |
| Data         | Supabase (Postgres, sign-in, Edge Functions), TanStack Query |
| Math display | React Native views, with KaTeX as the fallback               |
| Quality      | Jest, React Native Testing Library, ESLint, GitHub Actions   |
| Hosting      | EAS Hosting behind Cloudflare, App Store                     |

## Run it locally

You need Node.js 22.

```bash
npm ci
npx expo start --web
```

This uses the live database. The key is the public one that ships inside the app.

Checks, which also run on every pull request:

```bash
npm run typecheck
npm run lint
npm test
```

| Folder                 | Contents                                |
| ---------------------- | --------------------------------------- |
| `app/`                 | Pages. Each file is a route             |
| `components/`          | Screens, quiz parts and shared UI       |
| `api/`                 | Database and problem generator requests |
| `lib/`                 | Quiz logic, math drawing and helpers    |
| `supabase/migrations/` | Database changes                        |
| `tests/`               | Jest tests                              |

## Related projects

- [numblitz-server](https://github.com/ShanThatos/numblitz-server): the original problem engine and its trick language
- [PiCtrl](https://github.com/ShanThatos/pictrl): ran the original server on a Raspberry Pi

## Credits

Created by [Shanth Koka](https://github.com/ShanThatos), who designed and built the app, the tricks and the problem engine. The iOS app launched in November 2024. Since December 2026, Shanth has developed it with [Claude](https://claude.com/claude-code), whose work includes the automated tests, the Expo SDK 58 upgrade and the TypeScript version of the generator.
