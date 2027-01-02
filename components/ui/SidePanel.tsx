import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";
import useWindowSize from "~/hooks/use-window-size";
import { useIsFocused } from "expo-router";
import { Platform } from "react-native";
import { Drawer } from "react-native-drawer-layout";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export interface SidePanelProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  closeLabel: string;
  page: ReactNode;
  children: ReactNode;
}

type Panel = Omit<SidePanelProps, "page"> & { isActive: boolean };
const ShowPanel = createContext<(panel: Panel | null) => void>(() => undefined);

const SWIPE_PART = 0.4;
const BAR_HEIGHT = 49;

/** Stands around the sections, so that a panel covers Apple's bar too. */
export function SidePanelHost({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const { width } = useWindowSize();
  const { bottom } = useSafeAreaInsets();
  const open = !!panel?.isActive && panel.open;
  const isOnBottom = Platform.OS === "ios" && !Platform.isPad;
  return (
    <ShowPanel.Provider value={setPanel}>
      <Drawer
        open={open}
        onOpen={() => panel?.onOpen()}
        onClose={() => panel?.onClose()}
        swipeEnabled={!!panel?.isActive}
        swipeEdgeWidth={width * SWIPE_PART}
        configureGestureHandler={(gesture) =>
          open || !isOnBottom
            ? gesture
            : // A finger on the bar moves between the sections.
              gesture.hitSlop({
                left: 0,
                width: width * SWIPE_PART,
                bottom: -BAR_HEIGHT - bottom,
              })
        }
        drawerStyle={{ width: "82%", maxWidth: 340 }}
        overlayStyle={{ backgroundColor: "rgba(18,16,20,0.45)" }}
        overlayAccessibilityLabel={panel?.closeLabel}
        renderDrawerContent={() => panel?.children}
      >
        {children}
      </Drawer>
    </ShowPanel.Provider>
  );
}

export function SidePanel({ page, ...panel }: SidePanelProps) {
  const show = useContext(ShowPanel);
  const isActive = useIsFocused();
  useLayoutEffect(() => {
    show({ ...panel, isActive });
  });
  useEffect(
    () => () => {
      show(null);
    },
    [show],
  );
  return page;
}
