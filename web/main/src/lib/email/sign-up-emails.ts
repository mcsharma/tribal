import 'server-only'
import { createElement } from 'react'
import { sendEmail } from './send'
import { ExistingAccountEmail } from './templates/ExistingAccountEmail'

// Sign-ups never reveal whether an email already has an account: the screen
// always says "we sent you a link". For an existing account, this is the
// email that makes that true.

/** At most one of these per email per minute, however often it's tried. */
const THROTTLE_MS = 60_000
const lastSent = new Map<string, number>()

export async function sendExistingAccountEmail(user: {
  email: string
  name: string
}) {
  const now = Date.now()
  if (now - (lastSent.get(user.email) ?? 0) < THROTTLE_MS) return
  lastSent.set(user.email, now)
  await sendEmail({
    to: user.email,
    subject: 'You already have a Tribal account',
    body: createElement(ExistingAccountEmail, {
      name: user.name,
      url: `${process.env.BETTER_AUTH_URL}/`,
    }),
  })
}
