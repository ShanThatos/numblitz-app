import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { TextBox } from "~/components/ui/TextBox";

const box = () => screen.getByLabelText("Name");
const holds = () => box().props.defaultValue as string;

test.each(["contentSizeChange", "focus"])(
  "an empty box holds a space only until iOS shows it (%s)",
  async (event) => {
    await render(<TextBox aria-label="Name" />);
    expect(holds()).toBe(" ");
    await fireEvent(box(), event, {});
    expect(holds()).toBe("");
  },
);

test("the space never stays", async () => {
  jest.useFakeTimers();
  await render(<TextBox aria-label="Name" />);
  await act(() => {
    jest.advanceTimersByTime(1000);
  });
  expect(holds()).toBe("");
  jest.useRealTimers();
});

test("a box that starts with text is left alone", async () => {
  await render(<TextBox aria-label="Name" defaultValue="Maya" />);
  expect(holds()).toBe("Maya");
});
