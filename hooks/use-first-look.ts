import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "opened-results";
const MOST = 50;

const read = async () =>
  JSON.parse((await AsyncStorage.getItem(KEY)) ?? "[]") as string[];

/** Whether this device opens these results for the first time, once it knows. */
export default function useFirstLook(entry: string, isOut: boolean) {
  const [look, setLook] = useState<{ entry: string; isFirst: boolean }>();
  useEffect(() => {
    if (!isOut) return;
    let isGone = false;
    void (async () => {
      const opened = await read().catch((): string[] => []);
      if (isGone) return;
      const isFirst = !opened.includes(entry);
      setLook({ entry, isFirst });
      if (isFirst)
        await AsyncStorage.setItem(
          KEY,
          JSON.stringify([entry, ...opened].slice(0, MOST)),
        );
    })().catch(console.error);
    return () => {
      isGone = true;
    };
  }, [entry, isOut]);
  return look?.entry === entry ? look.isFirst : undefined;
}
