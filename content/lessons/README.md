# Explanations

One text file for each group of tricks. `node scripts/lessons.js` checks the arithmetic
in every line and turns them into the JSON that the app reads from
`trick_pages.lesson` in the database. **Changing a file here changes nothing in
the app until its JSON is in the database:** write a migration with
`node scripts/lessons.js supabase/migrations/<version>_<name>.sql <trick name>`
and apply it. No release is needed.

An answer that starts with ≈ is an estimate, and has to be within 5%.

Maths uses a short notation: `{3/5}` is a fraction, `x^2` a power, `14_5` a
base, `{.~36}` digits that repeat and `[1]` a carried number. For anything else,
write LaTeX between dollar signs. `**bold**` works in words.

| Line                                 | Meaning                                                                                                                                                                                                            |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `# name`                             | The trick's name in `mathgen_models`                                                                                                                                                                               |
| `> …`                                | What the trick is for                                                                                                                                                                                              |
| `## …`                               | A new tab, for tricks with kinds that work differently                                                                                                                                                             |
| `inside …`                           | What the page has, in up to about 35 letters, for its row under Concepts or Problem solving. Tricks under Mental math have none.                                                                                   |
| `find …, …`                          | Other words that the search finds it by, such as `find GCF, greatest common factor`. Under `>` for the whole page, under `##` for a tab, which then opens. Titles and tabs are found already.                      |
| `= …`                                | A formula, at the top                                                                                                                                                                                              |
| `\| name : math`                     | A part of the answer, under the formula                                                                                                                                                                            |
| `@ …`                                | What a letter in the formula stands for                                                                                                                                                                            |
| `groups 11 > 3 , 01 > 1`             | Digits that turn into others                                                                                                                                                                                       |
| `picture name : caption`             | A drawing from `components/screens/trick/pictures.tsx`                                                                                                                                                             |
| `pattern a:4 b:2/5 × a:4 b:3/5`      | How to recognize the problem, above the formula. See below.                                                                                                                                                        |
| `mark a above : Same`                | What the numbers with that letter have in common                                                                                                                                                                   |
| `learn title`                        | A piece of the idea behind the steps, for tricks that are concepts. The three lines below belong to it.                                                                                                            |
| `say …`                              | A sentence of it, above or below its box and math                                                                                                                                                                  |
| `box x , 3 by x , 5 > a , b ; c , d` | A rectangle cut into pieces: left sides, top sides, then each row of pieces                                                                                                                                        |
| `show … ; …`                         | Large math, with `;` between lines                                                                                                                                                                                 |
| `chart name`                         | A table from `components/screens/trick/charts.tsx`                                                                                                                                                                 |
| `rtl`                                | The answer is written from right to left                                                                                                                                                                           |
| `when …`                             | A reason to use the trick                                                                                                                                                                                          |
| `? problem ==> answer`               | The example beside the steps                                                                                                                                                                                       |
| `given …`                            | What is known before the first step                                                                                                                                                                                |
| `1. …`                               | A step in words, followed by its worked math in a `-` line                                                                                                                                                         |
| `- 3 × 4 = 12 ; w 2 1`               | Worked math, with `;` between lines. `w 2 1` is "Write 2, carry 1" and fills the answer's boxes; `s 2` only fills them. `arcs 0-2` joins digits of the problem, and `pairs 12-45` joins parts with several digits. |
| `+ situation : problem ==> answer`   | Another example, with the same number of `-` lines as there are steps                                                                                                                                              |
| `check …`                            | JavaScript that gives the answer, when the problem is not plain arithmetic                                                                                                                                         |
| `table title : a > b ; c > d`        | A small table                                                                                                                                                                                                      |
| `tip …`, `why …`                     | A tip, and lines of why it works                                                                                                                                                                                   |

## The pattern to recognize

Where spotting the problem is the hard part, `pattern` shows it above the
formula, with lines between the numbers that belong together. Leave it out where
the formula shows that already, so that ordinary pages don't get fuller. It
shows the problem of the `?` line, or its start and `…`.

- `a:4` belongs to the mark `a`, and `ab:5` to two marks. `^2` is raised.
- `b:2/5` is a fraction in one box. `a:5/b:9` has a box for each half, and
  `a:8/:11` only for the upper one.
- `mark a below : Add to 10` writes that under them. With `above` they are dark,
  and `above >` draws an arrow to the last one.

## Concept or trick?

A trick is one quick way to an answer: its page is a formula, steps and
examples. A concept, such as factoring, is something to understand: its page
starts with a tab made of `learn` lines, and the other tabs use it. Name that tab
after what it teaches, such as "What a Factorial Is", never "Basics" or "The idea". Say there what each new word means, before using it.

Labels are the names that a student would search for: "Permutations", not "In
Order", and "Prime Factorization", not "Made of Primes". The same goes for the
titles of `learn` lines. Tabs, `learn` titles
and table titles have capitals on each word: "What Is a Root?". Say "memorize", never "know by heart". The website
shows the formula again above the steps, so nothing needs to repeat it. A page
with more than about 6 tabs has too many: join some, or split the page.
