import 'server-only'
import {
  listCirclePosts,
  listReactors,
  listTopComments,
  summarizeReactions,
  type CommentRow,
  type PostRow,
  type ReactionSummary,
} from '@tribal/db'
import { photoObjectKey } from '@/lib/photos'
import { signedGetUrl } from '@/lib/storage'
import { isViewerInCircle } from './circles'
import { toCommentDTO } from './feedback'
import { getViewer } from './session'
import type {
  CommentPreviewDTO,
  MediaDTO,
  PhotoDTO,
  PostDTO,
  PostPageDTO,
} from './dto'
import { toVideoDTO } from './videos'

export const FEED_PAGE_SIZE = 10

/**
 * One page of a circle's feed, or null if the viewer isn't a member (or is
 * signed out). Not cached — the feed must be fresh on every request. Used by
 * the circle page (SSR, first page) and GET /api/circles/[circleId]/posts
 * (CSR, later pages), so both return identical shapes.
 */
export async function getCircleFeedPage(
  circleId: bigint,
  cursor: bigint | null = null,
): Promise<PostPageDTO | null> {
  const viewer = await getViewer()
  if (!viewer || !(await isViewerInCircle(circleId))) return null

  const page = await listCirclePosts({
    circleId,
    cursor,
    limit: FEED_PAGE_SIZE,
  })
  // Each post shows its most popular comment, and that comment its most
  // popular reply (the discussion's preview). A fixed handful of queries per
  // page, however many posts.
  const postTargetIds = page.posts.map((p) => p.targetId)
  const [reactors, topComments] = await Promise.all([
    listReactors({
      targetIds: postTargetIds,
      viewerId: viewer.id,
      perTarget: 3,
    }),
    listTopComments(postTargetIds),
  ])
  const topReplies = await listTopComments(
    [...topComments.values()].map((c) => c.targetId),
  )
  const reactions = await summarizeReactions({
    targetIds: [
      ...postTargetIds,
      ...[...topComments.values(), ...topReplies.values()].map(
        (c) => c.targetId,
      ),
    ],
    viewerId: viewer.id,
  })

  const toPreview = (comment: CommentRow): CommentPreviewDTO => {
    const reply = topReplies.get(comment.targetId)
    return {
      ...toCommentDTO(comment, reactions.get(comment.targetId)!, true),
      topReply: reply
        ? toCommentDTO(reply, reactions.get(reply.targetId)!, false)
        : null,
    }
  }

  return {
    posts: await Promise.all(
      page.posts.map(async (p) => {
        const top = topComments.get(p.targetId)
        return {
          ...(await toPostDTO(p, reactions.get(p.targetId)!)),
          reactors: reactors.get(p.targetId) ?? [],
          previewComment: top ? toPreview(top) : null,
        }
      }),
    ),
    nextCursor: page.nextCursor?.toString() ?? null,
  }
}

export async function toPhotoDTO(photo: {
  /** The photo's media ID — what a post attaches. */
  mediaId: bigint
  storageKey: string
  width: number
  height: number
}): Promise<PhotoDTO> {
  const [url, fullUrl] = await Promise.all([
    signedGetUrl(photoObjectKey(photo.storageKey, 'feed')),
    signedGetUrl(photoObjectKey(photo.storageKey, 'full')),
  ])
  return {
    kind: 'photo',
    id: photo.mediaId.toString(),
    url,
    fullUrl,
    width: photo.width,
    height: photo.height,
  }
}

async function toPostDTO(
  post: PostRow,
  reactions: ReactionSummary,
): Promise<Omit<PostDTO, 'reactors' | 'previewComment'>> {
  return {
    id: post.id.toString(),
    targetId: post.targetId.toString(),
    body: post.body,
    createdAt: post.createdAt.toISOString(),
    author: post.author,
    media: await Promise.all(
      post.media.flatMap(({ media }): Promise<MediaDTO>[] =>
        media.ownerPhoto
          ? [toPhotoDTO({ mediaId: media.id, ...media.ownerPhoto })]
          : media.ownerVideo
            ? [toVideoDTO(media.ownerVideo)]
            : [],
      ),
    ),
    reactionCount: post.target.reactionCount,
    commentCount: post.target.commentCount,
    topReactions: reactions.topTypes,
    viewerReaction: reactions.viewerType,
  }
}
