import { PropsWithChildren, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColors } from "~/lib/theme";
import { usePathname, useRouter } from "expo-router";
import {
  checkForUpdateAsync,
  fetchUpdateAsync,
  isEnabled,
  reloadAsync,
  useUpdates,
} from "expo-updates";
import { AppState, View } from "react-native";

const KEY = "last-restart";
/** Later than this, a restart would surprise someone who is reading. */
const FRESH_FOR_MS = 10_000;
const COME_BACK_WITHIN_MS = 30_000;
/** Pages that only show things. A restart anywhere else could lose something. */
const RESTARTS_ON = ["/", "/tests", "/tournament", "/progress"];

interface Restart {
  update: string;
  /** Where to go after it, until the app has gone there. */
  page?: string;
  at: number;
}

const lastRestart = async () =>
  JSON.parse((await AsyncStorage.getItem(KEY)) ?? "null") as Restart | null;

const fetchUpdate = async () => {
  const { isAvailable, isRollBackToEmbedded } = await checkForUpdateAsync();
  if (isAvailable || isRollBackToEmbedded) await fetchUpdateAsync();
};

/**
 * Starts the app again with new code from Expo Update, so that nobody has to
 * close it for that. Only right after the app is opened or comes back to the
 * front, and before the first touch. Otherwise the new code waits for the next
 * such moment. Expo fetches new code when the app starts, and this also does
 * when the app comes back.
 */
export function AppUpdates({ children }: PropsWithChildren) {
  const router = useRouter();
  const colors = useColors();
  const page = usePathname();
  const { isUpdatePending, downloadedUpdate } = useUpdates();
  const [isFresh, setIsFresh] = useState(true);
  const wasAway = useRef(false);

  const update =
    isUpdatePending && downloadedUpdate
      ? (downloadedUpdate.updateId ?? downloadedUpdate.createdAt.toISOString())
      : undefined;
  const canRestart = isFresh && RESTARTS_ON.includes(page);

  useEffect(() => {
    const goBack = async () => {
      const { page: before, ...last } = (await lastRestart()) ?? { at: 0 };
      if (!before) return;
      await AsyncStorage.setItem(KEY, JSON.stringify(last));
      if (Date.now() - last.at < COME_BACK_WITHIN_MS)
        router.navigate(before as "/");
    };
    goBack().catch(console.error);
  }, [router]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (status) => {
      if (status === "background") wasAway.current = true;
      if (status !== "active" || !wasAway.current) return;
      wasAway.current = false;
      setIsFresh(true);
      // Without internet there is nothing to do: the next time is soon enough.
      if (isEnabled) fetchUpdate().catch(() => undefined);
    });
    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!isFresh) return;
    const timer = setTimeout(() => {
      setIsFresh(false);
    }, FRESH_FOR_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [isFresh]);

  useEffect(() => {
    if (!update || !canRestart) return;
    let isStale = false;
    const restart = async () => {
      // Once for each update: if it can't start, Expo goes back to the code
      // before it, and trying again would never end.
      if ((await lastRestart())?.update === update || isStale) return;
      const now: Restart = { update, page, at: Date.now() };
      await AsyncStorage.setItem(KEY, JSON.stringify(now));
      await reloadAsync({
        reloadScreenOptions: {
          backgroundColor: colors.page,
          fade: true,
          spinner: { enabled: true, color: colors.soft, size: "medium" },
        },
      });
    };
    restart().catch(console.error);
    return () => {
      isStale = true;
    };
  }, [canRestart, colors, page, update]);

  return (
    <View
      className="flex-1"
      onTouchStart={() => {
        setIsFresh(false);
      }}
    >
      {children}
    </View>
  );
}
