import { File, Paths } from "expo-file-system";
import { Share } from "react-native";

/**
 * Hands a PDF to Apple's share screen, which prints it, saves it to Files or sends it. The website
 * downloads it instead: see `download.web.ts`.
 */
export const download = async (name: string, pdf: string) => {
  // iOS clears this folder by itself. Its name is what the share screen and a saved copy show.
  const file = new File(Paths.cache, `${name}.pdf`);
  await file.write(pdf);
  await Share.share({ url: file.uri });
};
