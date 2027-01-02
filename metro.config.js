const { getDefaultConfig } = require("expo/metro-config");
const { withNativewind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// Zod's error messages in 50 languages, which Metro can't leave out by itself.
const { resolveRequest } = config.resolver;
config.resolver.resolveRequest = (context, name, platform) =>
  name.startsWith("../locales/") &&
  /[\\/]zod[\\/]/.test(context.originModulePath)
    ? { type: "empty" }
    : (resolveRequest ?? context.resolveRequest)(context, name, platform);

module.exports = withNativewind(config);
