import { useEffect, useState } from "react";

/** Smaller changes come from the bars of the browser. */
const LEAST_KEYBOARD = 150;

/**
 * Whether the phone's keyboard makes the page shorter. Most browsers lay the keyboard over the page and
 * scroll to the text box instead. There nothing may move while it opens, so this stays false.
 */
export default function useKeyboardOpen() {
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    let width = window.innerWidth;
    let tallest = window.innerHeight;
    const onResize = () => {
      // Turned around, or another window size.
      if (window.innerWidth !== width) tallest = 0;
      width = window.innerWidth;
      tallest = Math.max(tallest, window.innerHeight);
      const isTyping = !!document.activeElement?.matches("input, textarea");
      setIsOpen(isTyping && tallest - window.innerHeight > LEAST_KEYBOARD);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
    };
  }, []);
  return isOpen;
}
