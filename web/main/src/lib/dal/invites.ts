import 'server-only'
import { findInviteLink, listPendingInvites } from '@tribal/db'
import { hashInviteToken } from '@/lib/invites'
import { isViewerInCircle } from './circles'
import type { PendingInviteDTO } from './dto'

/** What an invite link (/invite/<secret>) leads to. */
export type InviteLinkState =
  | { status: 'invalid' }
  | { status: 'expired'; circleName: string; inviterName: string | null }
  | { status: 'accepted'; circleId: string; circleName: string }
  | {
      status: 'valid'
      inviteId: bigint
      circleId: string
      circleName: string
      /** Who sent this email (or first invited them). */
      inviterName: string | null
      /** The invited email: only an account with it can accept. */
      email: string
    }

/**
 * Reads an invite link. No sign-in needed: the secret itself is what
 * entitles you to see who invited you where.
 */
export async function readInviteLink(token: string): Promise<InviteLinkState> {
  const link = await findInviteLink(hashInviteToken(token))
  if (!link) return { status: 'invalid' }
  const { invite } = link
  const circleName = invite.circle.name
  const inviterName = link.sentBy?.name ?? invite.invitedBy?.name ?? null
  if (invite.acceptedAt) {
    return {
      status: 'accepted',
      circleId: invite.circleId.toString(),
      circleName,
    }
  }
  if (link.expiresAt < new Date()) {
    return { status: 'expired', circleName, inviterName }
  }
  return {
    status: 'valid',
    inviteId: invite.id,
    circleId: invite.circleId.toString(),
    circleName,
    inviterName,
    email: invite.email,
  }
}

/** A circle's pending invites, for its members only. */
export async function getPendingInvites(
  circleId: bigint,
): Promise<PendingInviteDTO[] | null> {
  if (!(await isViewerInCircle(circleId))) return null
  const invites = await listPendingInvites(circleId)
  const now = new Date()
  return invites.map((invite) => ({
    id: invite.id.toString(),
    email: invite.email,
    invitedBy: invite.invitedBy?.name ?? null,
    lastSentAt: invite.lastSentAt?.toISOString() ?? null,
    expiresAt: invite.expiresAt?.toISOString() ?? null,
    expired: invite.expiresAt !== null && invite.expiresAt < now,
  }))
}
