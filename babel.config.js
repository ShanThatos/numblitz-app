/**
 * Takes each icon from its own file. The package's main file has all 1,700 of them, and
 * the website sent them to everyone: almost half of its download.
 */
const oneFilePerIcon = ({ types: t }) => ({
  visitor: {
    ImportDeclaration(path) {
      const { source, specifiers, importKind } = path.node;
      if (source.value !== "lucide-react-native" || importKind === "type")
        return;
      path.replaceWithMultiple(
        specifiers
          .filter((specifier) => specifier.importKind !== "type")
          .map(({ local, imported }) => {
            const file = imported.name
              .replace(/([a-z])([A-Z0-9])/g, "$1-$2")
              .toLowerCase();
            return t.importDeclaration(
              [t.importDefaultSpecifier(local)],
              t.stringLiteral(`lucide-react-native/icons/${file}`),
            );
          }),
      );
    },
  },
});

module.exports = function (api) {
  // Tests load the whole package, which Node can read as it is.
  const isTest = api.env("test");
  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
    plugins: isTest ? ["react-compiler"] : [oneFilePerIcon],
  };
};
