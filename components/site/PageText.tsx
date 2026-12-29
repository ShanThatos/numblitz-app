import { Trick, TrickFamily, TrickSummary } from "~/api/tricks";
import { TAB_NAMES } from "~/components/screens/home/LearnTabs";
import { COMPANY, COMPANY_SITE } from "~/lib/company";
import { fromNotation, toPlainText } from "~/lib/math";
import { LessonSection, trickPath, WorkedProblem } from "~/lib/trickPage";

// Plain HTML with the words of a page, for search engines and link previews that
// don't run the app. Only `app/+html.tsx` uses it, on the server.

const Lines = ({ lines = [] }: { lines?: string[] }) =>
  lines.map((line, i) => <p key={i}>{toPlainText(line)}</p>);

const Worked = ({ problem, given, steps, answer }: WorkedProblem) => (
  <>
    <p>
      <strong>{toPlainText(problem)}</strong>
    </p>
    {given && <p>{toPlainText(given)}</p>}
    {steps.length > 0 && (
      <ol>
        {steps.map((step, i) => (
          <li key={i}>
            {[step.do ?? "", ...step.math].filter(Boolean).map((line, j) => (
              <div key={j}>{toPlainText(line)}</div>
            ))}
          </li>
        ))}
      </ol>
    )}
    {answer && <p>Answer: {toPlainText(answer)}</p>}
  </>
);

const Section = ({ section }: { section: LessonSection }) => (
  <section>
    {section.label && <h2>{toPlainText(section.label)}</h2>}
    <Lines lines={section.formula} />
    <Lines lines={section.parts?.map(([name, math]) => `${name}: ${math}`)} />
    <Lines lines={section.letters} />
    <Lines lines={section.groups?.map(([from, to]) => `${from} → ${to}`)} />
    {section.caption && <Lines lines={[section.caption]} />}
    {section.learn?.map(({ title, text, box, math, after }) => (
      <div key={title}>
        <h3>{toPlainText(title)}</h3>
        <Lines lines={text} />
        <Lines
          lines={box?.cells.flatMap((row, i) =>
            row.map((cell, j) => `${box.left[i]} × ${box.top[j]} = ${cell}`),
          )}
        />
        <Lines lines={math} />
        <Lines lines={after} />
      </div>
    ))}
    {section.useWhen && (
      <>
        <h3>Use It When</h3>
        <Lines lines={section.useWhen} />
      </>
    )}
    {section.steps.length > 0 && (
      <>
        <h3>Steps</h3>
        <Worked {...section} />
      </>
    )}
    {section.table && (
      <>
        <h3>{toPlainText(section.table.title)}</h3>
        <Lines
          lines={section.table.rows.map(([when, value]) => `${when}: ${value}`)}
        />
      </>
    )}
    {section.tip && <Lines lines={[`Tip: ${section.tip}`]} />}
    {!!section.examples?.length && <h3>More Examples</h3>}
    {section.examples?.map((example, i) => (
      <div key={i}>
        <Lines lines={[example.when]} />
        <Worked {...example} />
      </div>
    ))}
    {section.why && !(section.learn && !section.steps.length) && (
      <>
        <h3>Why It Works</h3>
        <Lines lines={section.why} />
      </>
    )}
  </section>
);

export const TrickText = ({ trick }: { trick: Trick }) => (
  <main>
    <h1>{trick.title}</h1>
    <Lines lines={[trick.lesson.idea]} />
    {trick.lesson.sections.map((section, i) => (
      <Section key={i} section={section} />
    ))}
    <p>
      <a href="/">
        All mental math tricks, concepts and problem solving strategies
      </a>
    </p>
  </main>
);

export const HomeText = ({
  tricks,
  families,
  description,
}: {
  tricks: TrickSummary[];
  families: TrickFamily[];
  description: string;
}) => (
  <main>
    <h1>NumBlitz: Competition Math for Grades 3 to 8</h1>
    <p>{description}</p>
    {families.map((family) => (
      <section key={family.name}>
        <h2>
          {TAB_NAMES[family.tab]}: {family.display_name}
        </h2>
        <p>{family.about}</p>
        <ul>
          {tricks
            .filter((trick) => trick.family === family.name)
            .map((trick) => (
              <li key={trick.name}>
                <a href={trickPath(trick)}>{trick.title}</a>:{" "}
                {toPlainText(fromNotation(trick.example))}
              </li>
            ))}
        </ul>
      </section>
    ))}
    <p>
      <a href="/search">Find how to solve a problem</a>,{" "}
      <a href="/tournament">
        Weekly competitions in number sense and general math
      </a>
      , <a href="/teachers">number sense and general math tests to print</a>,{" "}
      <a href="/support">support</a>, <a href="/privacy">privacy policy</a>
    </p>
    <p>
      Run by <a href={COMPANY_SITE}>{COMPANY}</a>
    </p>
  </main>
);
