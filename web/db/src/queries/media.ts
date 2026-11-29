import { prisma } from '../client'
import type { PhotoNode, VideoNode } from '../__generated__/prisma/client'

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
