import { prisma } from '../client'

// Comments on any feedback target. A comment owns a target of its own, so
// replies are just comments left on a comment's target.

const commentSelect = {
  id: true,
  targetId: true,
  body: true,
  createdAt: true,
  author: { select: { id: true, name: true, username: true, image: true } },
  target: { select: { reactionCount: true, commentCount: true } },
} as const

export type CommentRow = Awaited<ReturnType<typeof createComment>>

/**
 * - POPULAR: most reactions first, ties newest first.
 * - RECENT: newest first.
 * Snowflake IDs are time-ordered, so "newest first" is `id DESC`.
 */
export type CommentSort = 'POPULAR' | 'RECENT'

/** Where the next page starts: the last comment of the previous page. */
export type CommentCursor = { id: bigint; reactionCount: number }

/**
 * One page of the comments left on a target, with keyset pagination.
 *
 * POPULAR orders by a count that changes while someone pages through, so a
 * comment whose count moves past the cursor can be skipped or shown twice;
 * callers dedupe by ID, and the order settles on the next load.
 */
export async function listComments({
  parentTargetId,
  sort,
  cursor,
  limit,
}: {
  parentTargetId: bigint
  sort: CommentSort
  cursor: CommentCursor | null
  limit: number
}) {
  const after = !cursor
    ? {}
    : sort === 'RECENT'
      ? { id: { lt: cursor.id } }
      : {
          OR: [
            { target: { reactionCount: { lt: cursor.reactionCount } } },
            {
              target: { reactionCount: cursor.reactionCount },
              id: { lt: cursor.id },
            },
          ],
        }
  const rows = await prisma.commentNode.findMany({
    where: { parentTargetId, ...after },
    orderBy:
      sort === 'RECENT'
        ? [{ id: 'desc' }]
        : [{ target: { reactionCount: 'desc' } }, { id: 'desc' }],
    take: limit + 1,
    select: commentSelect,
  })
  const hasMore = rows.length > limit
  const comments = hasMore ? rows.slice(0, limit) : rows
  const last = comments[comments.length - 1]
  return {
    comments,
    nextCursor:
      hasMore && last
        ? { id: last.id, reactionCount: last.target.reactionCount }
        : null,
  }
}

/**
 * The most popular comment on each of these targets (most reactions, ties
 * newest first), keyed by parent target ID. Targets without comments are
 * absent. Two queries for any number of targets — used for the comment
 * previews on a page of posts, and the reply previews under those.
 */
export async function listTopComments(
  parentTargetIds: bigint[],
): Promise<Map<bigint, CommentRow>> {
  if (parentTargetIds.length === 0) return new Map()
  const top = await prisma.$queryRaw<{ id: bigint }[]>`
    SELECT DISTINCT ON (c.parent_target_id) c.id
    FROM comment_nodes c
    JOIN feedback_target_nodes t ON t.id = c.target_id
    WHERE c.parent_target_id = ANY(${parentTargetIds}::bigint[])
    ORDER BY c.parent_target_id, t.reaction_count DESC, c.id DESC`
  if (top.length === 0) return new Map()
  const rows = await prisma.commentNode.findMany({
    where: { id: { in: top.map((r) => r.id) } },
    select: { ...commentSelect, parentTargetId: true },
  })
  return new Map(
    rows.map(({ parentTargetId, ...row }) => [parentTargetId, row]),
  )
}

/**
 * Leaves a comment on a target, creating the comment's own target in the
 * same circle.
 */
export async function createComment({
  parentTargetId,
  circleId,
  authorId,
  body,
}: {
  parentTargetId: bigint
  circleId: bigint
  authorId: string
  body: string
}) {
  return prisma.commentNode.create({
    // Relations via connect/create: Prisma doesn't allow raw foreign-key IDs
    // alongside a nested create.
    data: {
      parentTarget: { connect: { id: parentTargetId } },
      author: { connect: { id: authorId } },
      body,
      target: { create: { targetType: 'COMMENT', circleId } },
    },
    select: commentSelect,
  })
}
