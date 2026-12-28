import { Platform } from "react-native";

/** Everyone finds the tutor on the website. The iPhone app has none yet, because Apple reviews what is new. */
export const useHasTutor = () => Platform.OS === "web";
