import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { PrintSummary } from "~/api/prints";
import { PastPrints } from "~/components/screens/print/PastPrints";
import { useNewPrint } from "~/components/screens/print/use-new-print";
import { Pressable, Text } from "react-native";

const testOf = (id: string): PrintSummary => ({
  id,
  created_at: "2026-12-29T08:00:00Z",
  subject: "math",
  level: "middle",
});
const mockMake = jest.fn<Promise<PrintSummary>, []>();
const mockDelete = jest.fn((_ids: string[]) => Promise.resolve());
jest.mock("~/api/prints", () => {
  const query = jest.requireActual<typeof import("@tanstack/react-query")>(
    "@tanstack/react-query",
  );
  return {
    filesOf: () => ["test", "key", "all"],
    testCode: ({ id }: { id: string }) => id,
    useMakePrint: () => ({ mutateAsync: mockMake }),
    useDeletePrints: () => query.useMutation({ mutationFn: mockDelete }),
  };
});
jest.mock("~/api/tournaments", () => ({
  messageFor: (error: unknown) => (error ? "Try tomorrow" : ""),
}));
jest.mock("~/api/tricks", () => ({ useTricks: () => ({ data: [] }) }));
const mockGetFile = jest.fn(() => Promise.resolve("pdf"));
jest.mock("~/lib/print/files", () => ({
  makeFiles: () => Promise.resolve({ test: "pdf" }),
  getFile: () => mockGetFile(),
}));
const mockDownload = jest.fn();
jest.mock("~/lib/print/download", () => ({
  download: () => {
    mockDownload();
  },
}));

const Page = ({ old }: { old: PrintSummary[] }) => {
  const [prints, setPrints] = useState(old);
  const latest = useNewPrint();
  return (
    <>
      <Pressable
        onPress={() => {
          mockMake.mockImplementation(() => {
            setPrints([testOf("NEW"), ...old]);
            return Promise.resolve(testOf("NEW"));
          });
          latest.make({ subject: "math", level: "middle" });
        }}
      >
        <Text>Print</Text>
      </Pressable>
      <Text>
        {latest.marked ? `marked ${latest.marked.id}` : "none marked"}
      </Text>
      <PastPrints prints={prints} latest={latest} />
    </>
  );
};
const show = (old: PrintSummary[]) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Page old={old} />
    </QueryClientProvider>,
  );
const settle = () => act(() => new Promise((done) => setTimeout(done, 20)));

test("a new test is marked in the list and opens only when asked", async () => {
  await show([testOf("OLD")]);
  await fireEvent.press(screen.getByText("Print"));
  await settle();
  screen.getByText("marked NEW");
  expect(mockDownload).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByLabelText("Test, OLD"));
  await settle();
  screen.getByText("marked NEW");

  await fireEvent.press(screen.getByLabelText("Test, NEW"));
  await settle();
  screen.getByText("none marked");
  expect(mockDownload).toHaveBeenCalledTimes(2);
});

test("a long list shows only the latest three", async () => {
  await show(Array.from({ length: 100 }, (_, i) => testOf(`T${i.toString()}`)));
  screen.getByLabelText("Test, T2");
  expect(screen.queryByLabelText("Test, T3")).toBeNull();
  screen.getByText("See All 100");
});
