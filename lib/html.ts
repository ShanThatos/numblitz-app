import { KATEX_HEAD } from "~/lib/mathPage/head";

export interface KatexPageOptions {
  fontSize?: string;
  color?: string;
  align?: "left" | "center" | "right";
  textAlign?: "left" | "center" | "right";
}

/** For the formulas that `lib/math.ts` can't draw. */
export const buildKatexHtmlPage = (
  source: string,
  options: KatexPageOptions = {},
) => {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">

  ${KATEX_HEAD}

  <style>
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: fit-content;
      background-color: #0000;
    }
    body {
      font-size: ${options.fontSize ?? "1em"};
    }
    .katex {
      font-size: 1em;
    }
    .container {
      font-family: KaTeX_Main, "Times New Roman", serif;
      ${options.textAlign ? `text-align: ${options.textAlign};` : ""}
      width: fit-content;
      ${
        options.align === "left"
          ? "margin-left: 0; margin-right: auto;"
          : options.align === "right"
            ? "margin-left: auto; margin-right: 0;"
            : options.align === "center"
              ? "margin-left: auto; margin-right: auto;"
              : "margin-left: 0; margin-right: 0;"
      }
      ${options.color ? `color: ${options.color};` : ""}
    }
  </style>
</head>
<body>
  <div class="container">
    ${source}
  </div>
  <script>
    var katexRenderOptions = {
        delimiters: [
            {left: '$$', right: '$$', display: true},
            {left: '$', right: '$', display: false},
            {left: '\\\\(', right: '\\\\)', display: false},
            {left: '\\\\[', right: '\\\\]', display: true}
        ]
    }

    document.addEventListener("DOMContentLoaded", function() {
        renderMathInElement(document.body, katexRenderOptions);
    });
  </script>
</body>
</html>
  `;
};
