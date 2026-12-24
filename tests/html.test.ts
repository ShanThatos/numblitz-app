import {
  buildKatexHtmlPage,
  buildModelExplanationHtmlPage,
  buildQuestionsAnswersHtmlPage,
} from "~/lib/html";
import * as webHead from "~/lib/mathPage/head.web";
import { makeProblem } from "./problems";

const labels = (html: string) =>
  [...html.matchAll(/problem-label problem-(\w+)">(\d+)</g)].map(
    ([, state, number]) => `${number} ${state}`,
  );

describe("buildQuestionsAnswersHtmlPage", () => {
  test("marks each problem as correct, incorrect or skipped", () => {
    const problems = [makeProblem(), makeProblem(), makeProblem()];
    const html = buildQuestionsAnswersHtmlPage(problems, ["$5$", "$6$"]);
    expect(labels(html)).toEqual(["1 correct", "2 incorrect", "3 skipped"]);
  });

  test("shows a wrong answer in red with its units", () => {
    const html = buildQuestionsAnswersHtmlPage(
      [makeProblem({ units: "inches" })],
      ["$6$"],
    );
    expect(html).toContain('<div style="color: red;">$6$ inches</div>');
  });

  test.each(["", "$$", "$\\frac{}{}$"])(
    "shows %j as no answer",
    (emptyAnswer) => {
      const html = buildQuestionsAnswersHtmlPage(
        [makeProblem()],
        [emptyAnswer],
      );
      expect(html).toContain('<div style="color: red;">No answer</div>');
    },
  );

  test("letters the choices of a multiple choice problem", () => {
    const html = buildQuestionsAnswersHtmlPage(
      [
        makeProblem({
          format: "multiplechoice",
          choices: ["$1$", "$2$"],
          answer: "B",
        }),
      ],
      ["B"],
    );
    expect(html).toMatch(/>A<\/b>&nbsp; \$1\$/);
    expect(html).toMatch(/>B<\/b>&nbsp; \$2\$/);
    expect(labels(html)).toEqual(["1 correct"]);
  });
});

test("buildKatexHtmlPage applies its options", () => {
  const html = buildKatexHtmlPage("$x$", { fontSize: "2em", align: "center" });
  expect(html).toContain("font-size: 2em");
  expect(html).toContain("margin-left: auto; margin-right: auto;");
  expect(html).toContain("$x$");
});

test("the app's pages need no downloads", () => {
  const pages = [
    buildKatexHtmlPage("$x$"),
    buildModelExplanationHtmlPage("[]"),
  ];
  for (const html of pages) {
    expect(html).not.toMatch(/<script[^>]+src=|<link|url\((?!["']?data:)/);
    expect(html.match(/<script>/g)?.length).toBe(
      html.match(/<\/script>/g)?.length,
    );
  }
  expect(webHead.KATEX_HEAD).toContain("katex.min.js");
});
