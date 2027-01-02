import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react-native";
import { MovingPictureCard } from "~/components/screens/trick/MovingPictureCard";
import { readSvg } from "~/components/screens/trick/SvgPicture";
import useFirstLook from "~/hooks/use-first-look";
import { confettiLength, confettiPaths } from "~/lib/celebration";
import { LIGHT } from "~/lib/colors";
import { between, changesUntil } from "~/lib/moving";

import type { MovingStep } from "~/lib/moving";

test("values move by their numbers, and colors by their parts", () => {
  expect(between("translate(0 10)", "translate(20 -10)", 0.5)).toBe(
    "translate(10 0)",
  );
  expect(between("#000000", "#FF8000", 0.5)).toBe("#804000");
  expect(between("0", "1", 1)).toBe("1");
});

test("a step keeps what earlier steps changed", () => {
  const steps: MovingStep[] = [
    { say: "a", set: { box: { opacity: "1", fill: "red" } } },
    { say: "b", set: { box: { opacity: "0" } } },
  ];
  expect(changesUntil(steps, 1)).toEqual({
    box: { opacity: "0", fill: "red" },
  });
});

test("confetti is there between its start and its end only", () => {
  const bursts = [
    { x: 100, y: 100, angle: 90, spread: 90, power: 800, count: 12, delay: 50 },
  ];
  expect(confettiPaths(bursts, 3, 0).join("")).toBe("");
  expect(confettiPaths(bursts, 3, 600).every((path) => path)).toBe(true);
  expect(confettiPaths(bursts, 3, confettiLength(bursts)).join("")).toBe("");
});

test("a moving picture plays to its end and can be watched again", async () => {
  jest.useFakeTimers();
  await render(
    <MovingPictureCard
      picture={{
        svg: '<svg viewBox="0 0 10 10" aria-label="A box"><rect id="box" x="0" y="0" width="5" height="5" fill="var(--pale)" opacity="1"/></svg>',
        steps: [
          { say: "One box." },
          { say: "No box.", set: { box: { opacity: "0" } } },
        ],
      }}
    />,
  );
  screen.getByText("One box.");
  await fireEvent.press(screen.getByText("Watch"));
  await act(() => jest.advanceTimersByTimeAsync(2000));
  screen.getByText("No box.");
  await act(() => jest.advanceTimersByTimeAsync(2000));
  await fireEvent.press(screen.getByText("Watch Again"));
  screen.getByText("One box.");
  jest.useRealTimers();
});

test("a formula in a picture can be hidden, as any other text", () => {
  const { children } = readSvg(
    '<svg viewBox="0 0 10 10" aria-label="A letter"><text id="x" x="5" y="5" opacity="0">$x$</text></svg>',
    LIGHT,
  );
  expect(JSON.stringify(children)).toContain('"opacity":0');
});

test("only the first look at results counts, and only once they are out", async () => {
  const waiting = await renderHook(() => useFirstLook("a", false));
  expect(waiting.result.current).toBeUndefined();
  const first = await renderHook(() => useFirstLook("a", true));
  await waitFor(() => {
    expect(first.result.current).toBe(true);
  });
  const second = await renderHook(() => useFirstLook("a", true));
  await waitFor(() => {
    expect(second.result.current).toBe(false);
  });
});
