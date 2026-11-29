// Where a photo's files live in object storage. Shared by the app (which
// writes them at upload and signs URLs for them) and the seed (which writes
// demo photos the same way), so the two can't drift apart.

/**
 * Stored sizes. Each photo is resized once at upload, not per request:
 * `feed` fits the 680px feed column at ~1.5x density, `full` is for viewing
 * a photo on its own.
 */
export const PHOTO_SIZES = { feed: 1080, full: 2048 } as const
export type PhotoSize = keyof typeof PHOTO_SIZES

/** A photo's file at `size`: WebP, under its random storage key. */
export const photoObjectKey = (storageKey: string, size: PhotoSize) =>
  `${storageKey}/${PHOTO_SIZES[size]}.webp`
