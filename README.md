<div align="center">
  <img src="assets/images/icon-rounded.png" width="96" alt="NumBlitz icon">
  <h1>NumBlitz</h1>
  <p>Competition math for grades 3 to 8: learn number sense, mental math, concepts and problem solving, practice on endless generated problems, and compete every week.</p>
  <p>
    <a href="https://numblitz.app"><b>Website</b></a> ·
    <a href="https://apps.apple.com/us/app/numblitz/id6737863219"><b>App Store</b></a>
  </p>
</div>

<table>
  <tr>
    <td><img src="docs/home.png" alt="Learn, with tabs for mental math, concepts and problem solving, and example problems in a drawer"></td>
    <td><img src="docs/topic.png" alt="Multiplying by 11, with a drawing of how the digits add up"></td>
    <td><img src="docs/quiz.png" alt="Quiz question with a clock and keys for the answer"></td>
    <td><img src="docs/compete.png" alt="The next weekly competition, with its dates and tests"></td>
    <td><img src="docs/tutor.png" alt="The math tutor asking a small question about a rectangle, with a drawing"></td>
  </tr>
  <tr align="center">
    <td>Pick a topic</td>
    <td>Learn it step by step</td>
    <td>Beat the clock</td>
    <td>Compete every week</td>
    <td>Ask the tutor</td>
  </tr>
</table>

NumBlitz is for students in grades 3 to 8 who are getting ready for math competitions: number sense, where every problem is solved without scratch work, and general math. It also helps anyone who wants to be faster at mental math. One TypeScript codebase builds both the iOS app and the website.

## Features

- **More than 100 topics** in three parts: mental math tricks, concepts such as fractions and probability, and strategies for solving problems. Each has pictures and worked examples.
- **Search by problem.** Type 32 × 25 to see every trick that works on it, best first, and why. Typing a topic, such as GCF, works too.
- **Endless practice.** Every quiz has new problems, generated to fit the topic: 20 in 5 minutes for mental math, and 10 without a clock where speed isn’t the point. Practice goes on for as long as you like, shows how to solve any problem, and brings back the kinds you missed. Practice on the harder half of the topics is for members, and every explanation is free.
- **Weekly competitions** for members, taken at home and ranked by grade: number sense (80 questions in 10 minutes) and general math (50 questions in 40 minutes, some with drawings).
- **An AI math tutor** for members. Type a problem or add a photo, and it guides the student to the answer with small questions and drawings, and explains the ideas along the way. A parent gives permission first.
- **Practice tests and custom quizzes** for members: whole timed tests, or up to 20 problems on the topics they pick.
- **Solutions for the exact problem**, step by step, after a quiz or a test.
- **Tests and quizzes to print**, drawn as PDFs in the browser. Tests have an answer key and solutions. Samples are free, and new ones are for members.
- **Keys made for math**, with separate boxes for whole numbers, numerators and denominators. For tricks that work from right to left, so does typing. A physical keyboard works too.

![Concepts on the website](docs/website.png)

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
