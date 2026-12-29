import { PrintFile, PrintSummary, testCode } from "~/api/prints";
import { download } from "~/lib/print/download";

type Kind = Pick<PrintSummary, "subject" | "level">;

export const kindName = ({ subject, level }: Kind) =>
  subject === "worksheet"
    ? "quiz"
    : `${subject === "math" ? "general-math" : "number-sense"}-${level ?? ""}`;

const ENDINGS: Record<PrintFile, string> = {
  test: "",
  key: "-answers",
  lessons: "-explanations",
  all: "-all",
};

export const savePdf = (file: PrintFile, print: PrintSummary, pdf: string) => {
  download(`${kindName(print)}-${testCode(print)}${ENDINGS[file]}`, pdf);
};
