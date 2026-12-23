import { fireEvent } from "@testing-library/react-native";
import TabsLayout from "~/app/(tabs)/_layout";
import ModelButton from "~/components/screens/components/ModelButton";
import { Stack } from "expo-router";
import { renderRouter, screen, testRouter } from "expo-router/testing-library";
import { Text } from "react-native";

jest.mock("~/components/contexts/session", () => ({ useUser: jest.fn() }));

const model = {
  name: "times-11",
  category_name: "multiplying",
  display_name: "Multiplying by 11",
  display_image: "",
  difficulty: 1,
};

const openApp = () =>
  renderRouter({
    "(tabs)/_layout": TabsLayout,
    "(tabs)/index": () => <ModelButton model={model} hardResetNavigate />,
    "(tabs)/profile/index": () => null,
    "(tabs)/practice/_layout": () => <Stack />,
    "(tabs)/practice/index": () => <Text>all categories</Text>,
    "(tabs)/practice/[category]/index": () => <Text>one category</Text>,
    "(tabs)/practice/[category]/[model]/index": () => <Text>one trick</Text>,
  });

const expectTrickThenBackToPractice = async () => {
  expect(screen).toHavePathname("/practice/multiplying/times-11");
  await testRouter.back();
  expect(screen).toHavePathname("/practice/multiplying");
  await testRouter.back();
  expect(screen).toHavePathname("/practice");
};

test("a trick opened from home goes back through its category", async () => {
  await openApp();
  await fireEvent.press(screen.getByText("Multiplying by 11"));
  await expectTrickThenBackToPractice();
  await testRouter.back();
  expect(screen).toHavePathname("/");
});

test("it replaces whatever was open in the practice tab", async () => {
  await openApp();
  await testRouter.navigate("/practice/adding");
  await testRouter.push("/practice/adding/left-to-right");
  await testRouter.navigate("/");
  await fireEvent.press(screen.getByText("Multiplying by 11"));
  await expectTrickThenBackToPractice();
});
