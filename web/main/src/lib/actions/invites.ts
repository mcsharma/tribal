'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { acceptInvite } from '@tribal/db'
import { auth } from '@/lib/auth'
import { readInviteLink } from '@/lib/dal/invites'

export type JoinState = { error: string } | null

const JoinInput = z.object({
  token: z.string().min(1),
  mode: z.enum(['create', 'sign-in']),
  name: z.string().trim().max(60).optional(),
  password: z
    .string()
    .min(8, 'Use at least 8 characters.')
    .max(128, 'Keep it under 128 characters.'),
})

/**
 * Joins a circle from an invite link with a password: creates the account
 * (`create`), or signs into the invited email's existing one (`sign-in`),
 * then accepts the invite and goes to the circle.
 *
 * No verification email: the invite link was sent to that email, which
 * proves it's theirs, so the account is marked verified. That's also why
 * this can't use Better Auth's sign-up endpoint, which would send one and
 * hold back the session until it's clicked.
 */
export async function joinWithPasswordAction(
  _prev: JoinState,
  formData: FormData,
): Promise<JoinState> {
  const input = JoinInput.safeParse({
    token: formData.get('token'),
    mode: formData.get('mode'),
    name: formData.get('name') ?? undefined,
    password: formData.get('password'),
  })
  if (!input.success) return { error: input.error.issues[0]!.message }
  const { token, mode, name, password } = input.data

  const invite = await readInviteLink(token)
  if (invite.status !== 'valid') {
    return { error: 'This invite link no longer works. Reload the page.' }
  }
  const email = invite.email

  const ctx = await auth.$context
  const existing = await ctx.internalAdapter.findUserByEmail(email, {
    includeAccounts: true,
  })
  if (mode === 'create') {
    if (existing) {
      return { error: 'You already have an account. Sign in instead.' }
    }
    if (!name) return { error: 'Tell us your name.' }
    const user = await ctx.internalAdapter.createUser(
      { email, name, emailVerified: true },
      { method: 'email-password' },
    )
    await ctx.internalAdapter.linkAccount({
      userId: user.id,
      providerId: 'credential',
      accountId: user.id,
      password: await ctx.password.hash(password),
    })
  } else {
    const hash = existing?.accounts.find(
      (a) => a.providerId === 'credential',
    )?.password
    if (!existing || !hash) {
      return {
        error: existing
          ? 'This account signs in with Google. Use “Continue with Google”.'
          : 'There’s no account for this email yet. Create one instead.',
      }
    }
    if (!(await ctx.password.verify({ hash, password }))) {
      return { error: 'That password isn’t right.' }
    }
    // Signed up before but never verified: this link verifies them.
    if (!existing.user.emailVerified) {
      await ctx.internalAdapter.updateUser(existing.user.id, {
        emailVerified: true,
      })
    }
  }

  // Sets the session cookie (the nextCookies plugin).
  const session = await auth.api.signInEmail({
    body: { email, password },
    headers: await headers(),
  })
  const { circleId } = await acceptInvite({
    inviteId: invite.inviteId,
    userId: session.user.id,
  })
  redirect(`/c/${circleId}`)
}
