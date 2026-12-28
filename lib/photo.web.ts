import type { ChosenPhoto, Photo } from "./photo";

export type { ChosenPhoto, Photo };

/** Enough to read small print, and quick to send. */
const MOST_PIXELS = 1600;
/** Still readable, and about a tenth of the size. */
const SMALL_PIXELS = 1000;

type Picture = ImageBitmap | HTMLImageElement;

/** Makes it smaller. It also leaves out where and when the photo was taken. */
const drawAnew = (
  image: Picture,
  mostPixels: number,
  quality: number,
): Photo => {
  const scale = Math.min(1, mostPixels / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  // Clear parts of a screenshot would turn black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const type = "image/jpeg";
  return { type, data: canvas.toDataURL(type, quality).split(",")[1] };
};

/** The second way is slower, but opens some pictures that the first can't. */
const open = async (file: Blob): Promise<Picture> => {
  try {
    return await createImageBitmap(file);
  } catch {
    const image = new Image();
    const url = URL.createObjectURL(file);
    try {
      image.src = url;
      await image.decode();
      return image;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
};

const shrink = async (file: Blob): Promise<ChosenPhoto> => {
  const image = await open(file);
  const photo = {
    ...drawAnew(image, MOST_PIXELS, 0.85),
    small: drawAnew(image, SMALL_PIXELS, 0.5),
  };
  if ("close" in image) image.close();
  return photo;
};

let chooser: HTMLInputElement | undefined;

export const choosePhoto = () =>
  new Promise<ChosenPhoto | null>((resolve, reject) => {
    chooser?.remove();
    const input = document.createElement("input");
    chooser = input;
    input.type = "file";
    input.accept = "image/*";
    // Safari on iPhones can forget a chooser that isn't on the page, and then
    // the first photo never arrives. It stays there until the next one.
    input.hidden = true;
    document.body.append(input);
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      if (file) shrink(file).then(resolve, reject);
      else resolve(null);
    });
    input.addEventListener("cancel", () => {
      resolve(null);
    });
    input.click();
  });

export const onPastedPhoto = (take: (photo: Promise<ChosenPhoto>) => void) => {
  const paste = (event: ClipboardEvent) => {
    const file = [...(event.clipboardData?.files ?? [])].find((x) =>
      x.type.startsWith("image/"),
    );
    if (!file) return;
    event.preventDefault();
    take(shrink(file));
  };
  document.addEventListener("paste", paste);
  return () => {
    document.removeEventListener("paste", paste);
  };
};
