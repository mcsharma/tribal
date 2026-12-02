'use server'

import { redirect } from 'next/navigation'
import { refresh } from 'next/cache'
import { z } from 'zod'
import {
  addCircleMember,
  createCircle,
  findInvite,
  findUserByUsernameOrEmail,
  getCircle,
  isCircleMember,
  parseSnowflake,
} from '@tribal/db'
import { getViewer } from '@/lib/dal/session'
import { isViewerInCircle } from '@/lib/dal/circles'
import { sendInvite } from '@/lib/invites'

// Server Actions are public HTTP endpoints — always re-authenticate and
// re-validate here, never trust the calling component.

export type FormState =
  { ok: true; message: string } | { ok: false; error: string } | null

const CircleName = z
  .string()
  .trim()
  .min(1, 'Give your circle a name.')
  .max(60, 'Keep the name under 60 characters.')

export async function createCircleAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'Sign in to create a circle.' }

  const name = CircleName.safeParse(formData.get('name'))
  if (!name.success) return { ok: false, error: name.error.issues[0]!.message }

  const circle = await createCircle({ name: name.data, creatorId: viewer.id })
  redirect(`/c/${circle.id}`)
}

const AddMemberInput = z.object({
  circleId: z.string(),
  identifier: z.string().trim().min(1, 'Enter a username or email.').max(320),
})

export async function addMemberAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'Sign in to add people.' }

  const input = AddMemberInput.safeParse({
    circleId: formData.get('circleId'),
    identifier: formData.get('identifier'),
  })
  if (!input.success) {
    return { ok: false, error: input.error.issues[0]!.message }
  }
  const circleId = parseSnowflake(input.data.circleId)
  // Any member can add people; non-members get the same answer as for a
  // circle that doesn't exist.
  if (circleId === null || !(await isViewerInCircle(circleId))) {
    return { ok: false, error: 'Circle not found.' }
  }

  const identifier = input.data.identifier
  const user = await findUserByUsernameOrEmail(identifier)
  if (!user) {
    // Someone not on Tribal yet: invite them by email (a username can't be).
    const email = z.email().safeParse(identifier.toLowerCase())
    if (!email.success) {
      return {
        ok: false,
        error: identifier.includes('@')
          ? 'That doesn’t look like an email address.'
          : 'No one has that username. Use their email to invite them.',
      }
    }
    const circle = await getCircle(circleId)
    await sendInvite({
      circleId,
      circleName: circle!.name,
      email: email.data,
      sender: viewer,
    })
    refresh()
    return {
      ok: true,
      message: `Invitation sent to ${email.data}. They’ll get a link to join.`,
    }
  }
  if (await isCircleMember({ circleId, userId: user.id })) {
    return { ok: false, error: `${user.name} is already in this circle.` }
  }

  await addCircleMember({ circleId, userId: user.id, addedById: viewer.id })
  // Re-render the members page (and member count) for the person adding.
  refresh()
  return { ok: true, message: `Added ${user.name}.` }
}

/** Sends a pending invite again, with a fresh link (earlier ones still work). */
export async function resendInviteAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'Sign in to resend invites.' }
  const inviteId = parseSnowflake(String(formData.get('inviteId') ?? ''))
  const invite = inviteId === null ? null : await findInvite(inviteId)
  if (!invite || !(await isViewerInCircle(invite.circleId))) {
    return { ok: false, error: 'Invite not found.' }
  }
  if (invite.acceptedAt) {
    return { ok: false, error: 'They’ve already joined.' }
  }
  await sendInvite({
    circleId: invite.circleId,
    circleName: invite.circle.name,
    email: invite.email,
    sender: viewer,
  })
  refresh()
  return { ok: true, message: 'Sent' }
}
