// An update only reaches iPhone apps with the same fingerprint. These two don't
// end up in the app, so changing them must not cut it off from updates.
/** @type {import('@expo/fingerprint').Config} */
module.exports = { sourceSkips: ["PackageJsonScriptsAll", "GitIgnore"] };
