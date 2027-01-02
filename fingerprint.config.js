// An update only reaches iPhone apps with the same fingerprint. What is left out
// here doesn't end up in the app, so changing it must not cut it off from updates.
/** @type {import('@expo/fingerprint').Config} */
module.exports = {
  sourceSkips: ["PackageJsonScriptsAll", "GitIgnore"],
  fileHookTransform: (source, chunk) => {
    if (source.type !== "contents" || source.id !== "expoConfig" || !chunk)
      return chunk;
    const config = JSON.parse(chunk.toString());
    delete config.experiments.reactCompiler;
    return JSON.stringify(config);
  },
};
