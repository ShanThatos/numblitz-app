import { File, Paths } from "expo-file-system";
import { Share } from "react-native";

export const download = async (name: string, pdf: string) => {
  const file = new File(Paths.cache, `${name}.pdf`);
  await file.write(pdf);
  await Share.share({ url: file.uri });
};
