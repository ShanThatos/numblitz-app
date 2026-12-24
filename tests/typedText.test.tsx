import { act, renderHook } from "@testing-library/react-native";
import useTypedText from "~/hooks/use-typed-text";
import { Platform } from "react-native";

test("iOS never gets back what was typed, only what the app writes", async () => {
  expect(Platform.OS).toBe("ios");
  const { result } = await renderHook(() => useTypedText());
  const type = (text: string) =>
    act(() => {
      result.current.boxProps.onChangeText(text);
    });
  const write = (text: string) =>
    act(() => {
      result.current.write(text);
    });
  const expectBox = (text: string, value?: string, defaultValue = value) => {
    expect(result.current.text).toBe(text);
    expect(result.current.boxProps).toMatchObject({ value, defaultValue });
  };

  await type("3");
  await type("32");
  expectBox("32", undefined, "");
  await write("32 × ");
  expectBox("32 × ", "32 × ");
  await type("32 × 2");
  expectBox("32 × 2", undefined, "32 × ");
  await write("");
  expectBox("", "");
});
