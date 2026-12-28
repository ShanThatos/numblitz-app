// Animations need native code, so tests use the mock that Worklets ships.
jest.mock("react-native-worklets", () =>
  jest.requireActual<object>("react-native-worklets/src/mock"),
);

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual<object>(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
);

// A web view needs native code too.
jest.mock("react-native-webview", () => ({
  __esModule: true,
  default: () => null,
}));

// It listens to the navigation around a screen, which single screens don't have.
jest.mock("~/hooks/use-status-bar", () => ({
  __esModule: true,
  default: () => undefined,
}));

jest.mock("react-native-safe-area-context", () => ({
  ...jest.requireActual<object>("react-native-safe-area-context"),
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

// Nothing has a place on the screen in tests.
jest.mock("~/components/ui/PageScroll", () => ({
  ...jest.requireActual<object>("~/components/ui/PageScroll"),
  useStayInPlace: () => () => undefined,
}));
