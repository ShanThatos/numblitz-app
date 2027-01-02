import { Observe } from "expo-observe";

Observe.configure({
  sampleRate: 0,
  errorSampleRate: 1,
  dispatchingEnabled:
    !process.env.EXPO_PUBLIC_SUPABASE_API_URL?.includes("localhost"),
});

const withoutTyped = (text: string) =>
  text
    .replace(/"[^"]*("|$)/g, "(text)")
    .replace(/[^\s@]+@[^\s@]+/g, "(email)")
    .replace(/[?#]\S*[=&]\S*/g, "")
    .replace(/[\w-]{24,}/g, "(id)")
    .replace(/\d[\d\s().-]{5,}\d/g, "(number)")
    .slice(0, 300);

const clean = (error: unknown) => {
  const { name, message, stack } =
    error instanceof Error ? error : new Error(String(error));
  const cleaned = new Error(withoutTyped(message));
  cleaned.name = name;
  cleaned.stack = stack?.replace(message, () => cleaned.message);
  return cleaned;
};

export const reportError = (error: unknown) => {
  Observe.reportError(clean(error));
};

const handle = ErrorUtils.getGlobalHandler();
ErrorUtils.setGlobalHandler((error, isFatal) => {
  handle(clean(error), isFatal);
});

const LOST_CONNECTION = /network request failed|failed to fetch|abort/i;

interface Hermes {
  enablePromiseRejectionTracker?: (options: {
    allRejections: boolean;
    onUnhandled: (id: number, error: unknown) => void;
  }) => void;
}

// React Native reports these only while developing.
if (!__DEV__) {
  const { HermesInternal } = globalThis as { HermesInternal?: Hermes };
  HermesInternal?.enablePromiseRejectionTracker?.({
    allRejections: true,
    onUnhandled: (_id, error) => {
      if (error instanceof Error && !LOST_CONNECTION.test(error.message))
        reportError(error);
    },
  });
}
