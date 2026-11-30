import { prisma } from '../client'

// Pure data access — callers (web/main's DAL) check membership first.

const userSummarySelect = {
  id: true,
  name: true,
  username: true,
  image: true,
} as const

/** Circles the user belongs to, oldest first, with member counts. */
export async function listCirclesForUser(userId: string) {
  return prisma.circleNode.findMany({
    where: { members: { some: { userId } } },
    orderBy: { id: 'asc' },
    select: { id: true, name: true, _count: { select: { members: true } } },
  })
}

export type CircleSummary = Awaited<
  ReturnType<typeof listCirclesForUser>
>[number]

export async function getCircle(circleId: bigint) {
  return prisma.circleNode.findUnique({
    where: { id: circleId },
    select: {
      id: true,
      name: true,
      description: true,
      coverPhoto: { select: { storageKey: true, width: true, height: true } },
      _count: { select: { members: true } },
    },
  })
}

/** Creates a circle with its creator as the first member. */
export async function createCircle({
  name,
  creatorId,
}: {
  name: string
  creatorId: string
}) {
  return prisma.circleNode.create({
    data: {
      name,
      createdById: creatorId,
      members: { create: { userId: creatorId } },
    },
    select: { id: true, name: true },
  })
}

/**
 * Members in the order they joined, each with how many posts they've made
 * in the circle and whether they started it.
 */
export async function listCircleMembers(circleId: bigint) {
  const [circle, members, posts] = await Promise.all([
    prisma.circleNode.findUniqueOrThrow({
      where: { id: circleId },
      select: { createdById: true },
    }),
    prisma.circleMemberEdge.findMany({
      where: { circleId },
      orderBy: { joinedAt: 'asc' },
      select: {
        joinedAt: true,
        user: { select: userSummarySelect },
        addedBy: { select: userSummarySelect },
      },
    }),
    prisma.postNode.groupBy({
      by: ['authorId'],
      where: { circleId },
      _count: { _all: true },
    }),
  ])
  const postCounts = new Map(posts.map((p) => [p.authorId, p._count._all]))
  return members.map((m) => ({
    ...m,
    postCount: postCounts.get(m.user.id) ?? 0,
    isCreator: m.user.id === circle.createdById,
  }))
}

export async function isCircleMember({
  circleId,
  userId,
}: {
  circleId: bigint
  userId: string
}) {
  const row = await prisma.circleMemberEdge.findUnique({
    where: { circleId_userId: { circleId, userId } },
    select: { userId: true },
  })
  return row !== null
}

export async function addCircleMember({
  circleId,
  userId,
  addedById,
}: {
  circleId: bigint
  userId: string
  addedById: string
}) {
  return prisma.circleMemberEdge.create({
    data: { circleId, userId, addedById },
    select: { userId: true },
  })
}
