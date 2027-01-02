import useWindowSize from "~/hooks/use-window-size";

export default function useWideScreen() {
  const { width, height } = useWindowSize();
  return width >= 900 && height >= 500;
}
