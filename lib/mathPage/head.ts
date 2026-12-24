import files from "./files.json";

// The app carries its own copy of the maths libraries, because a question whose
// libraries fail to download is blank. scripts/bundle-math.js makes files.json.
export const KATEX_HEAD = `
<style>${files.katexCss}</style>
<script>${files.katexJs}</script>
<script>${files.autoRenderJs}</script>
`;

export const QUILL_HEAD = `
<script>${files.quillJs}</script>
<style>${files.quillCss}</style>
`;
