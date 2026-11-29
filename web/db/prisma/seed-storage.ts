// The seed's side of photos: the demo photos in prisma/seed-photos/ (they're
// personal, so that folder is gitignored; whatever JPEG/PNG/WebP/AVIF files
// are in it get used), stored the way real uploads are (see
// main/src/lib/photos.ts) in the S3 bucket configured in web/.env.
import { randomBytes } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import {
  CreateBucketCommand,
  DeleteObjectsCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import sharp from 'sharp'
import { PHOTO_SIZES, photoObjectKey, type PhotoSize } from '../src/photo-files'
import { createPhoto } from '../src/queries/media'

const PHOTOS_DIR = path.join(import.meta.dirname, 'seed-photos')
const IMAGE_FILE = /\.(jpe?g|png|webp|avif)$/i

type Rendition = {
  size: PhotoSize
  data: Buffer
  width: number
  height: number
  bytes: number
}

/** A demo photo, already resized (once, however many posts use it). */
export type DemoPhoto = {
  name: string
  renditions: Rendition[]
  landscape: boolean
}

/** The demo photos, sorted by file name; none if the folder is missing. */
export async function loadDemoPhotos(): Promise<DemoPhoto[]> {
  let names: string[]
  try {
    names = (await readdir(PHOTOS_DIR)).filter((n) => IMAGE_FILE.test(n)).sort()
  } catch {
    return []
  }
  return Promise.all(
    names.map(async (name) => {
      // Upright from EXIF, then metadata dropped (sharp's default), as at upload.
      const upright = sharp(
        await readFile(path.join(PHOTOS_DIR, name)),
      ).rotate()
      const renditions = await Promise.all(
        (Object.keys(PHOTO_SIZES) as PhotoSize[]).map(async (size) => {
          const { data, info } = await upright
            .clone()
            .resize({
              width: PHOTO_SIZES[size],
              height: PHOTO_SIZES[size],
              fit: 'inside',
              withoutEnlargement: true,
            })
            .webp({ quality: 82 })
            .toBuffer({ resolveWithObject: true })
          return {
            size,
            data,
            width: info.width,
            height: info.height,
            bytes: info.size,
          }
        }),
      )
      const full = renditions.find((r) => r.size === 'full')!
      return { name, renditions, landscape: full.width >= full.height }
    }),
  )
}

/**
 * The bucket, or null (with the reason) when storage isn't configured or
 * reachable, so the seed can carry on without photos.
 */
export async function openDemoStorage() {
  const env = (name: string) => process.env[name]
  const [endpoint, region, bucket, accessKeyId, secretAccessKey] = [
    'S3_ENDPOINT',
    'S3_REGION',
    'S3_BUCKET',
    'S3_ACCESS_KEY_ID',
    'S3_SECRET_ACCESS_KEY',
  ].map(env)
  if (!endpoint || !region || !bucket || !accessKeyId || !secretAccessKey) {
    return { storage: null, reason: 'S3_* is not set in web/.env' }
  }
  const s3 = new S3Client({
    endpoint,
    region,
    forcePathStyle: env('S3_FORCE_PATH_STYLE') === 'true',
    credentials: { accessKeyId, secretAccessKey },
  })
  try {
    await s3
      .send(new HeadBucketCommand({ Bucket: bucket }))
      .catch(() => s3.send(new CreateBucketCommand({ Bucket: bucket })))
  } catch (e) {
    return {
      storage: null,
      reason: `storage at ${endpoint} isn't reachable (${String(e)})`,
    }
  }

  return {
    reason: null,
    storage: {
      /** Stores a copy of `photo` as `uploaderId`'s upload; returns its media ID. */
      async store(uploaderId: string, photo: DemoPhoto) {
        const storageKey = `photos/${randomBytes(16).toString('hex')}`
        await Promise.all(
          photo.renditions.map((r) =>
            s3.send(
              new PutObjectCommand({
                Bucket: bucket,
                Key: photoObjectKey(storageKey, r.size),
                Body: r.data,
                ContentType: 'image/webp',
                CacheControl: 'private, max-age=31536000, immutable',
              }),
            ),
          ),
        )
        const full = photo.renditions.find((r) => r.size === 'full')!
        const { mediaId } = await createPhoto({
          uploaderId,
          storageKey,
          mimeType: 'image/webp',
          width: full.width,
          height: full.height,
          sizeBytes: full.bytes,
        })
        return mediaId
      },

      /** Deletes the files of photos whose rows are about to be deleted. */
      async deleteFiles(storageKeys: string[]) {
        const keys = storageKeys.flatMap((key) =>
          (Object.keys(PHOTO_SIZES) as PhotoSize[]).map((size) =>
            photoObjectKey(key, size),
          ),
        )
        for (let i = 0; i < keys.length; i += 1000) {
          await s3.send(
            new DeleteObjectsCommand({
              Bucket: bucket,
              Delete: {
                Objects: keys.slice(i, i + 1000).map((Key) => ({ Key })),
                Quiet: true,
              },
            }),
          )
        }
      },
    },
  }
}
