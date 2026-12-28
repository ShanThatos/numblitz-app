import { useEffect, useState } from "react";
import { Keyboard } from "react-native";

/** Whether the phone's keyboard covers the bottom of the screen. Never on the website. */
export default function useKeyboardOpen() {
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    const subscriptions = [
      Keyboard.addListener("keyboardWillShow", () => {
        setIsOpen(true);
      }),
      Keyboard.addListener("keyboardWillHide", () => {
        setIsOpen(false);
      }),
    ];
    return () => {
      for (const subscription of subscriptions) subscription.remove();
    };
  }, []);
  return isOpen;
}
