import { act, render, screen } from "@testing-library/react-native";
import { Drawer } from "~/components/ui/motion";
import { Text } from "react-native";

const drawer = (open: boolean) => (
  <Drawer open={open}>
    <Text>inside</Text>
  </Drawer>
);
const find = () =>
  screen.queryByText("inside", { includeHiddenElements: true });

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

test("a closed drawer holds nothing until it opens", async () => {
  await render(drawer(false));
  expect(find()).toBeNull();
  await screen.rerender(drawer(true));
  expect(find()).not.toBeNull();
});

test("a drawer empties only after it has slid shut", async () => {
  await render(drawer(true));
  await screen.rerender(drawer(false));
  expect(find()).not.toBeNull();
  await act(() => jest.advanceTimersByTimeAsync(1000));
  expect(find()).toBeNull();
});

test("a drawer opened again while it slides shut keeps what is inside", async () => {
  await render(drawer(true));
  await screen.rerender(drawer(false));
  await screen.rerender(drawer(true));
  await act(() => jest.advanceTimersByTimeAsync(1000));
  expect(find()).not.toBeNull();
});
