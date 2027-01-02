import type KeyTouches from "~/components/ui/KeyTouches";
import type { ComponentProps } from "react";
import type { Drawer } from "react-native-drawer-layout";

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

// It slides on the phone's own side, so here it is just open or shut.
jest.mock("react-native-drawer-layout", () => {
  const { createElement, Fragment } =
    jest.requireActual<typeof import("react")>("react");
  return {
    Drawer: ({
      open,
      children,
      renderDrawerContent,
    }: ComponentProps<typeof Drawer>) =>
      createElement(Fragment, null, children, open && renderDrawerContent()),
  };
});

// The phone's own side watches the keys. Here a key gets these events itself.
jest.mock("~/components/ui/KeyTouches", () => {
  const { cloneElement } = jest.requireActual<typeof import("react")>("react");
  const { View } =
    jest.requireActual<typeof import("react-native")>("react-native");
  return {
    __esModule: true,
    KeyArea: View,
    default: ({ onDown, onUp, children }: ComponentProps<typeof KeyTouches>) =>
      cloneElement(children, { onTouchStart: onDown, onTouchEnd: onUp }),
  };
});
