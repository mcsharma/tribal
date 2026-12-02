'use server'

import { z } from 'zod'
import { auth } from '@/lib/auth'
import { sendExistingAccountEmail } from '@/lib/email/sign-up-emails'

/**
 * "Resend email" on the Check your inbox screen. Sends whatever that email
 * should get: a fresh verification link if its account is unverified, "you
 * already have an account" if it's verified, nothing if there's no account.
 * Always answers the same way, so it can't be used to probe emails.
 */
export async function resendSignUpEmailAction(email: string) {
  const parsed = z.email().safeParse(email.trim().toLowerCase())
  if (!parsed.success) return
  const ctx = await auth.$context
  const found = await ctx.internalAdapter.findUserByEmail(parsed.data)
  if (!found) return
  if (found.user.emailVerified) await sendExistingAccountEmail(found.user)
  else
    await auth.api.sendVerificationEmail({
      body: { email: parsed.data, callbackURL: '/' },
    })
}
