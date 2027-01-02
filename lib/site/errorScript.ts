import { siteUrl } from "./pageHead";

const api = process.env.EXPO_PUBLIC_SUPABASE_API_URL ?? "";
const key = process.env.EXPO_PUBLIC_SUPABASE_API_KEY ?? "";

// Written for old browsers and outside the app's own code, because a browser
// that can't read that code must be able to say so.
export const errorScript = `
(function () {
  if (location.origin !== ${JSON.stringify(siteUrl(""))}) return;
  var sent = {};
  var count = 0;
  function browser() {
    var agent = navigator.userAgent;
    var name = agent.match(/(CriOS|FxiOS|Firefox|Edg|Chrome)\\/\\d+/) || agent.match(/Version\\/\\d+/);
    var device = agent.match(/iPhone|iPad|Android|CrOS|Windows|Mac OS X/);
    return name ? name[0].replace("Version", "Safari") + (device ? " " + device[0] : "") : "";
  }
  function send(message, stack) {
    message = String(message || "");
    stack = String(stack || "");
    if (stack.indexOf(location.host + "/_expo/") < 0 || stack.indexOf("-extension://") >= 0) return;
    if (/failed to fetch|load failed|networkerror|network request failed|abort/i.test(message)) return;
    if (sent[message] || count >= 5) return;
    sent[message] = true;
    count++;
    fetch(${JSON.stringify(`${api}/rest/v1/rpc/send_website_error`)}, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: ${JSON.stringify(key)} },
      body: JSON.stringify({ message: message, stack: stack, page: location.pathname, browser: browser() }),
      keepalive: true
    }).catch(function () {});
  }
  addEventListener("error", function (event) {
    var file = event.target && event.target.src;
    if (file) send("This file did not load", file);
    else {
      var stack = String((event.error && event.error.stack) || "");
      var place = event.filename + ":" + event.lineno + ":" + event.colno;
      send(event.message, stack.indexOf("/_expo/") < 0 ? stack + "\\n" + place : stack);
    }
  }, true);
  addEventListener("unhandledrejection", function (event) {
    var error = event.reason;
    if (error && error.stack) send(error.name + ": " + error.message, error.stack);
  });
})();
`;
