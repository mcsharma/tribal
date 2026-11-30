// Limits on what a post can carry. Not server-only: the composer checks
// them up front for quick feedback, and the server enforces them anyway.

/** Photos and videos together. */
export const MAX_MEDIA_PER_POST = 10
export const MAX_PHOTO_BYTES = 20 * 1024 * 1024 // 20 MB
export const MAX_VIDEO_BYTES = 1024 ** 3 // 1 GB
export const MAX_VIDEO_SECONDS = 10 * 60
