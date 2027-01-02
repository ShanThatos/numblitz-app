// The script sends each address without what follows "?" and keeps nothing in
// the browser. "spa" off: it must not follow people from page to page.
const SETTINGS = JSON.stringify({
  token: "7400126430a4463784f9aebc67667919",
  spa: false,
});

export const countVisit = `
if (location.host === "numblitz.app" && !navigator.webdriver) {
  var counter = document.createElement("script");
  counter.type = "module";
  counter.src = "https://static.cloudflareinsights.com/beacon.min.js";
  counter.setAttribute("data-cf-beacon", '${SETTINGS}');
  document.head.appendChild(counter);
}
`;
