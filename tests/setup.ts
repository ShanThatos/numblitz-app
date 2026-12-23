// Animations need native code, so tests use the mock that Worklets ships.
jest.mock("react-native-worklets", () =>
  jest.requireActual<object>("react-native-worklets/src/mock"),
);
