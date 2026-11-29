import { prisma } from '../client'
import type { ReactionType } from '../__generated__/prisma/enums'

// Reactions on any feedback target (posts, comments, …).

/** Sets (or changes) the user's reaction on a target. */
export async function setReaction({
  targetId,
  userId,
  type,
}: {
  targetId: bigint
  userId: string
  type: ReactionType
}) {
  await prisma.reactionEdge.upsert({
    where: { targetId_userId: { targetId, userId } },
    create: { targetId, userId, type },
    update: { type },
  })
}

export async function removeReaction({
  targetId,
  userId,
}: {
  targetId: bigint
  userId: string
}) {
  await prisma.reactionEdge.deleteMany({ where: { targetId, userId } })
}

export type ReactionSummary = {
  /** Up to 3 reaction types, most used first. */
  topTypes: ReactionType[]
  /** The viewer's own reaction, if any. */
  viewerType: ReactionType | null
}

/**
 * Per-target reaction breakdown for a batch of targets (a feed page, a list
 * of comments): two queries regardless of how many. Totals come from
 * feedback_targets.reaction_count instead.
 */
export async function summarizeReactions({
  targetIds,
  viewerId,
}: {
  targetIds: bigint[]
  viewerId: string
}): Promise<Map<bigint, ReactionSummary>> {
  const summaries = new Map<bigint, ReactionSummary>(
    targetIds.map((id) => [id, { topTypes: [], viewerType: null }]),
  )
  if (targetIds.length === 0) return summaries

  const [groups, mine] = await Promise.all([
    prisma.reactionEdge.groupBy({
      by: ['targetId', 'type'],
      where: { targetId: { in: targetIds } },
      _count: { _all: true },
    }),
    prisma.reactionEdge.findMany({
      where: { targetId: { in: targetIds }, userId: viewerId },
      select: { targetId: true, type: true },
    }),
  ])

  const byTarget = new Map<bigint, { type: ReactionType; count: number }[]>()
  for (const g of groups) {
    const list = byTarget.get(g.targetId) ?? []
    list.push({ type: g.type, count: g._count._all })
    byTarget.set(g.targetId, list)
  }
  for (const [targetId, list] of byTarget) {
    list.sort((a, b) => b.count - a.count)
    summaries.get(targetId)!.topTypes = list.slice(0, 3).map((r) => r.type)
  }
  for (const r of mine) summaries.get(r.targetId)!.viewerType = r.type
  return summaries
}

/**
 * Up to `perTarget` people who reacted to each target, for "Elena, Sam + 3":
 * the viewer first if they reacted, then most recent first. One query for
 * any number of targets; targets without reactions are absent.
 */
export async function listReactors({
  targetIds,
  viewerId,
  perTarget,
}: {
  targetIds: bigint[]
  viewerId: string
  perTarget: number
}): Promise<Map<bigint, { id: string; name: string }[]>> {
  const result = new Map<bigint, { id: string; name: string }[]>()
  if (targetIds.length === 0) return result
  const rows = await prisma.$queryRaw<
    { target_id: bigint; user_id: string; name: string }[]
  >`
    SELECT r.target_id, r.user_id, u.name
    FROM (
      SELECT target_id, user_id,
        ROW_NUMBER() OVER (
          PARTITION BY target_id
          ORDER BY (user_id = ${viewerId}) DESC, created_at DESC
        ) AS rank
      FROM reaction_edges
      WHERE target_id = ANY(${targetIds}::bigint[])
    ) r
    JOIN user_nodes u ON u.id = r.user_id
    WHERE r.rank <= ${perTarget}
    ORDER BY r.target_id, r.rank`
  for (const row of rows) {
    const list = result.get(row.target_id) ?? []
    list.push({ id: row.user_id, name: row.name })
    result.set(row.target_id, list)
  }
  return result
}
