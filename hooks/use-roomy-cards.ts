import useWindowSize from "~/hooks/use-window-size";
import useWideScreen from "./use-wide-screen";

export default function useRoomyCards() {
  const { width } = useWindowSize();
  return useWideScreen() && width >= 1024;
}
