export interface Photo {
  type: string;
  /** In base64. */
  data: string;
}

/**
 * Null when nothing was chosen. In the iPhone app always, because choosing a
 * photo needs a native part there, so a new App Store version.
 */
export const choosePhoto = (): Promise<Photo | null> => Promise.resolve(null);

/** Calls back with each picture that is pasted. Returns how to stop. */
export const onPastedPhoto = (_take: (photo: Promise<Photo>) => void) => () =>
  undefined;
