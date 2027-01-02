import { fireEvent, render, screen } from "@testing-library/react-native";
import { Charts } from "~/components/screens/trick/Charts";

const head = ["fractions", "decimals", "percents"];

test("covers a column, and shows one answer when its row is pressed", async () => {
  await render(
    <Charts
      canCover
      charts={[
        {
          title: "Fifths",
          head,
          rows: [
            ["one fifth", ".2", "20%"],
            ["two fifths", ".4", "40%"],
          ],
        },
      ]}
    />,
  );
  expect(screen.getByText("20%")).toBeTruthy();
  await fireEvent.press(screen.getByText("Cover\npercents"));
  expect(screen.queryByText("20%")).toBeNull();
  expect(screen.getByText(".2")).toBeTruthy();
  await fireEvent.press(screen.getByText(".2"));
  expect(screen.getByText("20%")).toBeTruthy();
  expect(screen.queryByText("40%")).toBeNull();
  await fireEvent.press(screen.getByText("Cover\npercents"));
  expect(screen.getByText("40%")).toBeTruthy();
});
