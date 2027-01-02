import { reportError } from "~/lib/reportError";

const mockReport = jest.fn();
jest.mock("expo-observe", () => ({
  Observe: {
    configure: jest.fn(),
    reportError: (error: Error) => mockReport(error) as unknown,
  },
}));

test("what someone typed is taken out of an error before it is sent", () => {
  const error = new TypeError(
    'Can’t read "my dog Max" of maya@example.com, 713-555-1234',
  );
  reportError(error);
  const [[sent]] = mockReport.mock.calls as [[Error]];
  expect(sent.name).toBe("TypeError");
  expect(sent.message).toBe("Can’t read (text) of (email) (number)");
  expect(sent.stack).toContain("reportError.test");
  expect(sent.stack).not.toMatch(/Max|maya|713/);
});
