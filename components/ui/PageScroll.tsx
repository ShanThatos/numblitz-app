import {
  createContext,
  RefObject,
  useCallback,
  useContext,
  useRef,
} from "react";
import {
  ScrollView,
  ScrollViewInstance,
  ScrollViewProps,
  ViewInstance,
} from "react-native";

const Scroll = createContext<RefObject<ScrollViewInstance | null> | null>(null);

export function PageScroll({
  ref,
  ...props
}: ScrollViewProps & { ref?: RefObject<ScrollViewInstance | null> }) {
  const own = useRef<ScrollViewInstance>(null);
  const scroll = ref ?? own;
  return (
    <Scroll value={scroll}>
      <ScrollView {...props} ref={scroll} />
    </Scroll>
  );
}

export const useStayInPlace = () => {
  const scroll = useContext(Scroll);
  return useCallback(
    (view: ViewInstance | null, duration: number) => {
      const page = scroll?.current;
      if (!page || !view) return;
      const start = view.getBoundingClientRect().top;
      const end = Date.now() + duration;
      let frame = requestAnimationFrame(function follow() {
        const moved = view.getBoundingClientRect().top - start;
        if (Math.abs(moved) >= 0.5)
          page.scrollTo({ y: page.scrollTop + moved, animated: false });
        if (Date.now() < end) frame = requestAnimationFrame(follow);
      });
      return () => {
        cancelAnimationFrame(frame);
      };
    },
    [scroll],
  );
};
