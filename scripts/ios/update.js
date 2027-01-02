// Sends today's code to iPhone apps that are already installed, or undoes that.
//
//   node scripts/ios/update.js send   (by .eas/workflows/update-app.yml)
//   node scripts/ios/update.js undo   (by .eas/workflows/undo-app-update.yml)
//
// Both need a signed-in eas-cli, which Expo's workflows have. update-app.yml sends only main: from any
// other branch it does everything except the last step. update-app-from-branch.yml sends the branch
// that it runs on, for a tested commit that main has moved on from.
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "../..");
const CHANNEL = "production";
const { env } = require("../../eas.json").build.production;

const run = (command, args, options = {}) =>
  execFileSync(command, args, {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 1e8,
    stdio: ["ignore", "pipe", "inherit"],
    ...options,
  });
const eas = (...args) =>
  JSON.parse(
    run("npx", ["eas-cli@28.5.0", ...args, "--json", "--non-interactive"]),
  );

const files = (folder) =>
  fs
    .readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));

const send = () => {
  const { runtimeVersion } = JSON.parse(
    run("npx", ["expo-updates", "runtimeversion:resolve", "--platform", "ios"]),
  );
  console.log(`This code needs an app with runtime version ${runtimeVersion}.`);

  // The same settings as the App Store build. `eas update` ignores them, and
  // .env too, which would send an app that can't find its database.
  run(
    "npx",
    ["expo", "export", "--platform", "ios", "--clear", "--source-maps"],
    {
      env: { ...process.env, ...env, EXPO_NO_DOTENV: "1" },
      stdio: ["ignore", "inherit", "inherit"],
    },
  );
  const code = files(path.join(root, "dist/_expo/static/js/ios"));
  for (const [name, value] of Object.entries(env)) {
    if (!code.some((file) => fs.readFileSync(file).includes(value)))
      throw new Error(`${name} is missing from the update.`);
  }

  const builds = eas(
    ...["build:list", "--platform", "ios", "--status", "finished"],
    ...["--channel", CHANNEL, "--runtime-version", runtimeVersion],
  );
  if (!builds.length) {
    throw new Error(
      "No App Store build can run this code, because something outside the app's own code changed. Release a new version instead.",
    );
  }
  console.log(
    `For ${builds.map((build) => `${build.appVersion} (${build.appBuildVersion})`).join(", ")}.`,
  );

  if (process.env.REF_NAME !== "main" && process.env.SEND_BRANCH !== "yes") {
    console.log("Not on main, so nothing was sent.");
    return;
  }
  const message = run("git", ["log", "-1", "--format=%h %s"]).trim();
  const updates = eas(
    ...["update", "--channel", CHANNEL, "--platform", "ios"],
    ...["--environment", "production", "--message", message],
    ...["--skip-bundler", "--input-dir", "dist", "--upload-source-maps"],
  );
  console.log(`Sent "${message}": ${updates.map(({ id }) => id).join(", ")}`);
};

const undo = () => {
  const [latest] = eas(
    ...["update:list", "--branch", CHANNEL, "--platform", "ios"],
    ...["--limit", "1"],
  ).currentPage;
  if (!latest) throw new Error("There is no update to undo.");
  console.log(`Undoing "${latest.message}".`);
  eas(
    ...["update:roll-back-to-embedded", "--channel", CHANNEL],
    ...["--platform", "ios", "--runtime-version", latest.runtimeVersion],
    ...["--message", "Back to the App Store version"],
  );
  console.log(
    "Apps go back to their App Store code when they are next opened, or one time later.",
  );
};

const action = { send, undo }[process.argv[2]];
if (!action) throw new Error("Say send or undo.");
action();
