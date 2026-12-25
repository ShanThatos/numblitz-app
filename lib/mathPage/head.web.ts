// The website loads the maths libraries only when a page needs them, which keeps
// its own download small. They are in public/katex, not on a public CDN, so that no
// other company sees who visits. scripts/bundle-math.js puts them there.
export const KATEX_HEAD = `
<link rel="stylesheet" href="/katex/katex.min.css">
<script src="/katex/katex.min.js"></script>
<script src="/katex/auto-render.min.js"></script>
`;
