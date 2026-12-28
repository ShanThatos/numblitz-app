import { File } from "expo-file-system";
import { ImageManipulator, ImageRef, SaveFormat } from "expo-image-manipulator";
import {
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
  UIImagePickerPreferredAssetRepresentationMode,
} from "expo-image-picker";
import { ActionSheetIOS, Alert, Linking } from "react-native";
import { withoutPrivateParts } from "./jpeg";

export interface Photo {
  type: string;
  /** In base64. */
  data: string;
}

/** A photo to send, with the small copy that is kept. */
export interface ChosenPhoto extends Photo {
  small: Photo;
}

/** Enough to read small print, and quick to send. */
const MOST_PIXELS = 1600;
/** Still readable, and about a tenth of the size. */
const SMALL_PIXELS = 1000;

/** Nobody expects their photos to stay in the app's folder. */
const forget = (uri: string) => {
  try {
    new File(uri).delete();
  } catch {
    // iOS empties that folder by itself, only later.
  }
};

/** Draws it anew, which also turns it upright. */
const drawAnew = async (
  image: ImageRef,
  mostPixels: number,
  quality: number,
): Promise<Photo> => {
  const scale = Math.min(1, mostPixels / Math.max(image.width, image.height));
  const drawn = await ImageManipulator.manipulate(image)
    .resize({ width: Math.max(1, Math.round(image.width * scale)) })
    .renderAsync();
  const { uri, base64 } = await drawn.saveAsync({
    format: SaveFormat.JPEG,
    compress: quality,
    base64: true,
  });
  forget(uri);
  if (!base64) throw new Error("no picture");
  return { type: "image/jpeg", data: withoutPrivateParts(base64) };
};

const shrink = async (uri: string): Promise<ChosenPhoto> => {
  try {
    // A photo from the camera is too large to hold in memory as it is.
    const image = await ImageManipulator.manipulate(uri, {
      maxWidth: MOST_PIXELS,
      maxHeight: MOST_PIXELS,
    }).renderAsync();
    return {
      ...(await drawAnew(image, MOST_PIXELS, 0.85)),
      small: await drawAnew(image, SMALL_PIXELS, 0.5),
    };
  } finally {
    forget(uri);
  }
};

const askWhere = () =>
  new Promise<"camera" | "library" | null>((resolve) => {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        options: ["Take a photo", "Choose a photo", "Cancel"],
        cancelButtonIndex: 2,
      },
      (index) => {
        resolve((["camera", "library"] as const)[index] ?? null);
      },
    );
  });

/** iOS asks only once. After a no, only its settings can change that. */
const mayUseCamera = async () => {
  if ((await requestCameraPermissionsAsync()).granted) return true;
  Alert.alert(
    "NumBlitz can’t use the camera",
    "Allow it in Settings, or choose a photo that you already have.",
    [
      { text: "Cancel", style: "cancel" },
      { text: "Open Settings", onPress: () => void Linking.openSettings() },
    ],
  );
  return false;
};

/** Null when nothing was chosen. */
export const choosePhoto = async (): Promise<ChosenPhoto | null> => {
  const where = await askWhere();
  if (!where) return null;
  if (where === "camera" && !(await mayUseCamera())) return null;
  // iOS shows its own page for choosing, so the app sees only the chosen one.
  const { assets } =
    where === "camera"
      ? await launchCameraAsync()
      : await launchImageLibraryAsync({
          preferredAssetRepresentationMode:
            UIImagePickerPreferredAssetRepresentationMode.Current,
        });
  return assets?.[0] ? shrink(assets[0].uri) : null;
};

/** Calls back with each picture that is pasted. Returns how to stop. */
export const onPastedPhoto =
  (_take: (photo: Promise<ChosenPhoto>) => void) => () =>
    undefined;
