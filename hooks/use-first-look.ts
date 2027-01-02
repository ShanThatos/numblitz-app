import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "opened-results";
const MOST = 50;

const read = async () =>
  JSON.parse((await AsyncStorage.getItem(KEY)) ?? "[]") as string[];

export default function useFirstLook(entry: string, isOut: boolean) {
  const [look, setLook] = useState<{ entry: string; isFirst: boolean }>();
  useEffect(() => {
    if (!isOut) return;
    const leaving = new AbortController();
    void (async () => {
      const opened = await read().catch((): string[] => []);
      if (leaving.signal.aborted) return;
      const isFirst = !opened.includes(entry);
      setLook({ entry, isFirst });
      if (isFirst)
        await AsyncStorage.setItem(
          KEY,
          JSON.stringify([entry, ...opened].slice(0, MOST)),
        );
    })().catch(console.error);
    return () => {
      leaving.abort();
    };
  }, [entry, isOut]);
  return look?.entry === entry ? look.isFirst : undefined;
}
