import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SmallPrint } from "~/components/ui/SmallPrint";

const mockSend = jest.fn((_name: string, _values: { message: string }) =>
  Promise.resolve(),
);
jest.mock("~/lib/clients", () => ({
  supabase: {
    rpc: (name: string, values: { message: string }) => ({
      throwOnError: () => mockSend(name, values),
    }),
  },
}));
jest.mock("~/api/contact", () => ({
  useContact: () => ({ data: { email: "help@x.test" } }),
}));
jest.mock("expo-router", () => ({
  Link: ({ children }: { children: unknown }) => children,
  usePathname: () => "/progress",
}));

const open = async () => {
  await fireEvent.press(screen.getByText("Feedback"));
  // The popup moves in a moment later.
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
};

test("sends feedback from a popup, and keeps the text until it is sent", async () => {
  const client = new QueryClient();
  await render(
    <QueryClientProvider client={client}>
      <SmallPrint />
    </QueryClientProvider>,
  );
  await open();
  await fireEvent.press(screen.getByText("Send"));
  expect(mockSend).not.toHaveBeenCalled();

  await fireEvent.changeText(
    screen.getByLabelText("Your feedback"),
    " The clock is too fast ",
  );
  await fireEvent.press(screen.getByLabelText("Close"));
  await open();
  mockSend.mockRejectedValueOnce(new Error("offline"));
  await fireEvent.press(screen.getByText("Send"));
  await screen.findByText(/didn’t send/);

  await fireEvent.press(screen.getByText("Send"));
  await screen.findByText(/^Thank you/);
  expect(mockSend).toHaveBeenLastCalledWith(
    "send_feedback",
    expect.objectContaining({
      message: "The clock is too fast",
      page: "/progress",
    }),
  );

  await fireEvent.press(screen.getByText("Done"));
  await open();
  expect(screen.queryByDisplayValue("The clock is too fast")).toBeNull();
  client.clear();
});
