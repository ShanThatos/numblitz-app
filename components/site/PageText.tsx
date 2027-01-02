import { Fragment } from "react";
import { PrintedTest } from "~/api/prints";
import { Subject } from "~/api/tournaments";
import { Trick, TrickFamily, TrickSummary } from "~/api/tricks";
import { TAB_NAMES } from "~/components/screens/home/LearnTabs";
import { written } from "~/components/screens/results/Review";
import { COMPANY, COMPANY_SITE } from "~/lib/company";
import { fromNotation, toPlainText } from "~/lib/math";
import elementaryMath from "~/lib/print/samples/elementary-math.json";
import elementary from "~/lib/print/samples/elementary.json";
import middleMath from "~/lib/print/samples/math.json";
import middle from "~/lib/print/samples/middle.json";
import { otherTestPage, TEST_PAGES, WITH_ANSWERS } from "~/lib/site/testPages";
import { LEVELS, SUBJECTS } from "~/lib/tournament";
import {
  LessonSection,
  skillPath,
  trickPath,
  WorkedProblem,
} from "~/lib/trickPage";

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
    {section.why && (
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
    {trick.builds_on && (
      <p>
        Know this first:{" "}
        {trick.builds_on.map((topic, i) => (
          <Fragment key={topic.name}>
            {i > 0 && ", "}
            <a href={skillPath(topic)}>{topic.title}</a>
          </Fragment>
        ))}
      </p>
    )}
    {trick.lesson.sections.map((section, i) => (
      <Section key={i} section={section} />
    ))}
    {trick.related && (
      <>
        <h2>Related Topics</h2>
        <ul>
          {trick.related.map((topic) => (
            <li key={topic.name}>
              <a href={trickPath(topic)}>{topic.title}</a>
            </li>
          ))}
        </ul>
      </>
    )}
    <p>
      <a href="/">
        All mental math tricks, concepts and problem solving strategies
      </a>
    </p>
  </main>
);

const SAMPLES = {
  number_sense: { elementary, middle },
  math: { elementary: elementaryMath, middle: middleMath },
};

export const TestText = ({
  subject,
  tricks,
}: {
  subject: Subject;
  tricks: TrickSummary[];
}) => {
  const { title, intro, rules, questions } = TEST_PAGES[subject];
  const other = otherTestPage(subject);
  return (
    <main>
      <h1>{title}</h1>
      <Lines lines={[intro, WITH_ANSWERS]} />
      {(["elementary", "middle"] as const).map((level) => {
        const test = SAMPLES[subject][level] as unknown as PrintedTest;
        return (
          <section key={level}>
            <h2>
              {LEVELS[level]} {SUBJECTS[subject]} Questions
            </h2>
            {questions[level].map((at) => {
              const problem = test.questions[at];
              const { name, question, answer } = problem;
              const topic = tricks.find((trick) => trick.name === name);
              return (
                <div key={at}>
                  <Worked
                    problem={question}
                    steps={test.solutions?.[at]?.[0]?.steps ?? []}
                    answer={written(
                      { ...problem, choices: problem.choices ?? undefined },
                      answer,
                    )}
                  />
                  {topic && (
                    <p>
                      <a href={trickPath(topic)}>Learn {topic.title}</a>
                    </p>
                  )}
                </div>
              );
            })}
          </section>
        );
      })}
      <h2>How the Test Works</h2>
      <ul>
        {rules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ul>
      <p>
        <a href={other.path}>{other.title}</a>,{" "}
        <a href="/">every topic, explained step by step</a>,{" "}
        <a href="/tournament">weekly virtual competitions</a>
      </p>
    </main>
  );
};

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
      <a href="/number-sense-practice-test">Number sense practice test</a>,{" "}
      <a href="/general-math-practice-test">general math practice test</a>,{" "}
      <a href="/search">find how to solve a problem</a>,{" "}
      <a href="/tournament">
        weekly competitions in number sense and general math
      </a>
      , <a href="/teachers">number sense and general math tests to print</a>,{" "}
      <a href="/support">support</a>, <a href="/privacy">privacy policy</a>
    </p>
    <p>
      Run by <a href={COMPANY_SITE}>{COMPANY}</a>
    </p>
  </main>
);
