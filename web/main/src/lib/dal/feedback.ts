import 'server-only'
import {
  findFeedbackTarget,
  findTargetType,
  getTargetCounts,
  listComments,
  summarizeReactions,
  type CommentCursor,
  type CommentRow,
  type FeedbackTargetWithOwner,
  type ReactionSummary,
} from '@tribal/db'
import { isViewerInCircle } from './circles'
import { getViewer } from './session'
import type {
  CommentDTO,
  CommentPageDTO,
  CommentSortDTO,
  ReactionStateDTO,
} from './dto'

// Reactions and comments on any feedback target (posts, comments, …). The
// permission rule is the same for every type: you can see a target, and so
// react to or comment on it, iff you're in its circle.

/** Comments (or replies) per page when a discussion or comment is expanded. */
export const COMMENTS_PAGE_SIZE = 3

/** The target, or null if it doesn't exist or the viewer can't see it. */
export async function getAccessibleTarget(
  targetId: bigint,
): Promise<FeedbackTargetWithOwner | null> {
  const target = await findFeedbackTarget(targetId)
  if (!target || !(await isViewerInCircle(target.circleId))) return null
  return target
}

/**
 * Whether a new comment may be left on this target. Two levels: comments on
 * posts, and replies to those comments — not replies to replies.
 */
export async function canCommentOn(
  target: FeedbackTargetWithOwner,
): Promise<boolean> {
  switch (target.owner.type) {
    case 'POST':
      return true
    case 'COMMENT':
      return (
        (await findTargetType(target.owner.comment.parentTargetId)) === 'POST'
      )
  }
}

/**
 * One page of the comments left on a target (a post's comments, or a
 * comment's replies), or null if the viewer can't see it.
 */
export async function getComments(
  parentTargetId: bigint,
  sort: CommentSortDTO,
  cursor: string | null,
): Promise<CommentPageDTO | null> {
  const viewer = await getViewer()
  const parent = viewer ? await getAccessibleTarget(parentTargetId) : null
  if (!viewer || !parent) return null

  const page = await listComments({
    parentTargetId,
    sort: sort === 'recent' ? 'RECENT' : 'POPULAR',
    cursor: parseCommentCursor(cursor),
    limit: COMMENTS_PAGE_SIZE,
  })
  const reactions = await summarizeReactions({
    targetIds: page.comments.map((c) => c.targetId),
    viewerId: viewer.id,
  })
  // Every comment here shares the same parent, so one answer for all: they
  // can be replied to only if they're comments on a post.
  const canReply = parent.targetType === 'POST'
  return {
    comments: page.comments.map((c) =>
      toCommentDTO(c, reactions.get(c.targetId)!, canReply),
    ),
    nextCursor: page.nextCursor
      ? `${page.nextCursor.reactionCount}.${page.nextCursor.id}`
      : null,
  }
}

/** "<reactionCount>.<id>" → cursor; anything malformed starts over. */
function parseCommentCursor(cursor: string | null): CommentCursor | null {
  const match = cursor?.match(/^(\d{1,9})\.(\d{1,19})$/)
  if (!match) return null
  return { reactionCount: Number(match[1]), id: BigInt(match[2]!) }
}

/** Fresh reaction state for one target, e.g. after the viewer reacted. */
export async function getReactionState(
  targetId: bigint,
  viewerId: string,
): Promise<ReactionStateDTO> {
  const [counts, summaries] = await Promise.all([
    getTargetCounts(targetId),
    summarizeReactions({ targetIds: [targetId], viewerId }),
  ])
  const summary = summaries.get(targetId)!
  return {
    reactionCount: counts?.reactionCount ?? 0,
    topReactions: summary.topTypes,
    viewerReaction: summary.viewerType,
  }
}

export function toCommentDTO(
  comment: CommentRow,
  reactions: ReactionSummary,
  canReply: boolean,
): CommentDTO {
  return {
    id: comment.id.toString(),
    targetId: comment.targetId.toString(),
    body: comment.body,
    createdAt: comment.createdAt.toISOString(),
    author: comment.author,
    reactionCount: comment.target.reactionCount,
    topReactions: reactions.topTypes,
    viewerReaction: reactions.viewerType,
    replyCount: comment.target.commentCount,
    canReply,
  }
}
