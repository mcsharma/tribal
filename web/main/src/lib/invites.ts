import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { createElement } from 'react'
import { addInviteLink } from '@tribal/db'
import { sendEmail } from '@/lib/email/send'
import { InviteEmail } from '@/lib/email/templates/InviteEmail'

// Invite links: /invite/<secret>. The secret is 32 random bytes; only its
// SHA-256 is stored, so a database leak doesn't hand out working links.
// Every email gets its own link, valid for 4 weeks.

export const INVITE_LINK_DAYS = 28

export const hashInviteToken = (token: string) =>
  createHash('sha256').update(token).digest('hex')

/** Emails someone an invitation to a circle (a first invite or a resend). */
export async function sendInvite({
  circleId,
  circleName,
  email,
  sender,
}: {
  circleId: bigint
  circleName: string
  /** Lowercased. */
  email: string
  sender: { id: string; name: string }
}) {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + INVITE_LINK_DAYS * 24 * 3600 * 1000)
  await addInviteLink({
    circleId,
    email,
    sentById: sender.id,
    tokenHash: hashInviteToken(token),
    expiresAt,
  })
  await sendEmail({
    to: email,
    subject: `${sender.name} invited you to ${circleName} on Tribal`,
    body: createElement(InviteEmail, {
      inviterName: sender.name,
      circleName,
      url: `${process.env.BETTER_AUTH_URL}/invite/${token}`,
      expiresAt,
    }),
  })
}
