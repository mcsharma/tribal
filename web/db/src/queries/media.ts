import { prisma } from '../client'
import type {
  PhotoNode,
  Prisma,
  VideoNode,
} from '../__generated__/prisma/client'

// Media: a shared media_nodes row (what posts attach, so photos and videos
// share one ordered list) owned by one kind-specific node.

/**
 * What a media row belongs to. As with feedback targets, the schema has one
 * `owner…` relation per kind; callers get this union and narrow with
 * `switch (owner.type)`. Adding a kind = one case here and in findMedia.
 */
export type MediaOwner =
  { type: 'PHOTO'; photo: PhotoNode } | { type: 'VIDEO'; video: VideoNode }

/** A media row with a typed owner, or null. */
export async function findMedia(id: bigint) {
  const row = await prisma.mediaNode.findUnique({
    where: { id },
    include: { ownerPhoto: true, ownerVideo: true },
  })
  if (!row) return null
  const { ownerPhoto, ownerVideo, ...media } = row
  let owner: MediaOwner
  switch (row.kind) {
    case 'PHOTO':
      owner = { type: 'PHOTO', photo: ownerPhoto! }
      break
    case 'VIDEO':
      owner = { type: 'VIDEO', video: ownerVideo! }
      break
  }
  return { ...media, owner }
}

/** Creates a photo and its media row (what a post attaches) together. */
export async function createPhoto({
  uploaderId,
  storageKey,
  mimeType,
  width,
  height,
  sizeBytes,
}: {
  uploaderId: string
  storageKey: string
  mimeType: string
  width: number
  height: number
  sizeBytes: number
}) {
  return prisma.photoNode.create({
    data: {
      storageKey,
      mimeType,
      width,
      height,
      sizeBytes,
      media: {
        create: { kind: 'PHOTO', uploader: { connect: { id: uploaderId } } },
      },
    },
    select: { mediaId: true, storageKey: true, width: true, height: true },
  })
}

/** What the app reads about a video. */
export const videoSelect = {
  mediaId: true,
  status: true,
  providerUploadId: true,
  providerAssetId: true,
  playbackId: true,
  error: true,
  durationMs: true,
  width: true,
  height: true,
} as const
export type VideoRow = Prisma.VideoNodeGetPayload<{
  select: typeof videoSelect
}>

/**
 * Creates a video (status UPLOADING) and its media row together, once the
 * provider has handed out an upload for it.
 */
export async function createVideo({
  uploaderId,
  providerUploadId,
}: {
  uploaderId: string
  providerUploadId: string
}) {
  return prisma.videoNode.create({
    data: {
      providerUploadId,
      media: {
        create: { kind: 'VIDEO', uploader: { connect: { id: uploaderId } } },
      },
    },
    select: videoSelect,
  })
}

/**
 * A video by its media ID, with who may see it: its uploader, and (once
 * it's in a post) the members of that post's circle.
 */
export async function findVideo(mediaId: bigint) {
  return prisma.videoNode.findUnique({
    where: { mediaId },
    select: {
      ...videoSelect,
      media: {
        select: {
          uploaderId: true,
          post: { select: { post: { select: { circleId: true } } } },
        },
      },
    },
  })
}

/** A video by the provider's upload or asset ID (for its webhooks). */
export async function findVideoByProviderId({
  uploadId,
  assetId,
}: {
  uploadId?: string
  assetId?: string
}) {
  if (!uploadId && !assetId) return null
  return prisma.videoNode.findFirst({
    where: {
      OR: [
        ...(uploadId ? [{ providerUploadId: uploadId }] : []),
        ...(assetId ? [{ providerAssetId: assetId }] : []),
      ],
    },
    select: videoSelect,
  })
}

export async function updateVideo(
  mediaId: bigint,
  data: Prisma.VideoNodeUpdateInput,
) {
  return prisma.videoNode.update({
    where: { mediaId },
    data,
    select: videoSelect,
  })
}
