import { prisma } from '../client'

// Circle invites: one per person (email) per circle, and one link per
// invitation email sent. A link's secret is stored only as a SHA-256 hash;
// callers hash the secret from a URL before looking it up.

const inviterSelect = { select: { id: true, name: true } } as const

/**
 * Records an invitation email: creates the invite on first send, and
 * always adds a new link (so links from earlier emails keep working until
 * they expire).
 */
export async function addInviteLink({
  circleId,
  email,
  sentById,
  tokenHash,
  expiresAt,
}: {
  circleId: bigint
  email: string
  sentById: string
  tokenHash: string
  expiresAt: Date
}) {
  const invite = await prisma.circleInviteNode.upsert({
    where: { circleId_email: { circleId, email } },
    create: { circleId, email, invitedById: sentById },
    update: {},
    select: { id: true, acceptedAt: true },
  })
  await prisma.circleInviteLinkNode.create({
    data: { inviteId: invite.id, tokenHash, sentById, expiresAt },
  })
  return invite
}

/** A link by its hashed secret, with its invite, circle and inviter. */
export async function findInviteLink(tokenHash: string) {
  return prisma.circleInviteLinkNode.findUnique({
    where: { tokenHash },
    select: {
      expiresAt: true,
      invite: {
        select: {
          id: true,
          email: true,
          acceptedAt: true,
          circleId: true,
          circle: { select: { name: true } },
          invitedBy: inviterSelect,
        },
      },
      sentBy: inviterSelect,
    },
  })
}

/** An invite by ID (for resending), with its circle. */
export async function findInvite(inviteId: bigint) {
  return prisma.circleInviteNode.findUnique({
    where: { id: inviteId },
    select: {
      id: true,
      email: true,
      acceptedAt: true,
      circleId: true,
      circle: { select: { name: true } },
    },
  })
}

/**
 * A circle's invites not accepted yet, newest first, each with who invited
 * and its latest email (when sent, and when that link expires).
 */
export async function listPendingInvites(circleId: bigint) {
  const invites = await prisma.circleInviteNode.findMany({
    where: { circleId, acceptedAt: null },
    orderBy: { id: 'desc' },
    select: {
      id: true,
      email: true,
      invitedBy: inviterSelect,
      links: {
        orderBy: { sentAt: 'desc' },
        take: 1,
        select: { sentAt: true, expiresAt: true },
      },
    },
  })
  return invites.map(({ links, ...invite }) => ({
    ...invite,
    lastSentAt: links[0]?.sentAt ?? null,
    expiresAt: links[0]?.expiresAt ?? null,
  }))
}

/**
 * Accepts an invite for `userId`, all at once: adds them to the circle
 * (added by whoever invited them), marks the invite accepted, and marks
 * their email verified (the link was emailed to it). Safe to repeat.
 */
export async function acceptInvite({
  inviteId,
  userId,
}: {
  inviteId: bigint
  userId: string
}) {
  return prisma.$transaction(async (tx) => {
    const invite = await tx.circleInviteNode.findUniqueOrThrow({
      where: { id: inviteId },
      select: { circleId: true, invitedById: true },
    })
    await tx.circleMemberEdge.upsert({
      where: { circleId_userId: { circleId: invite.circleId, userId } },
      create: {
        circleId: invite.circleId,
        userId,
        addedById: invite.invitedById,
      },
      update: {},
    })
    await tx.circleInviteNode.updateMany({
      where: { id: inviteId, acceptedAt: null },
      data: { acceptedAt: new Date(), acceptedById: userId },
    })
    await tx.userNode.update({
      where: { id: userId },
      data: { emailVerified: true },
    })
    return { circleId: invite.circleId }
  })
}
