import AsyncStorage from "@react-native-async-storage/async-storage";
import { SignUp } from "~/api/tournaments";

const KEY = "sign-up-to-send";
const KEEP_FOR_MS = 30 * 60 * 1000;

/** On the website, signing in loads another page, so the form waits here. */
export const keepSignUp = (signUp: SignUp) =>
  AsyncStorage.setItem(KEY, JSON.stringify({ ...signUp, at: Date.now() }));

const readKeptSignUp = async (): Promise<SignUp | null> => {
  const kept = await AsyncStorage.getItem(KEY);
  if (!kept) return null;
  const { at, ...signUp } = JSON.parse(kept) as SignUp & { at: number };
  if (Date.now() - at < KEEP_FOR_MS) return signUp;
  await AsyncStorage.removeItem(KEY);
  return null;
};

export const hasKeptSignUp = async () => !!(await readKeptSignUp());

/** Gives it once, so that it is never sent twice. */
export const takeKeptSignUp = async () => {
  const signUp = await readKeptSignUp();
  await AsyncStorage.removeItem(KEY);
  return signUp;
};
