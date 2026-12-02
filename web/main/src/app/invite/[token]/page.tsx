import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Flame } from 'lucide-react'
import { isGoogleEnabled } from '@/lib/auth'
import { readInviteLink } from '@/lib/dal/invites'
import { getViewer, getViewerEmail } from '@/lib/dal/session'
import { isViewerInCircle } from '@/lib/dal/circles'
import { Card } from '@/components/ui/card'
import { InviteJoin } from '@/components/auth/InviteJoin'
import { SignOutAndRetry } from '@/components/auth/SignOutAndRetry'

export const metadata: Metadata = { title: 'You’re invited' }

/**
 * An invite link: /invite/<secret>, from an invitation email. Signed out,
 * it offers to create a password, sign in, or continue with Google; then
 * (or straight away, if already signed in as the invited email) you join
 * the circle and land on it. Only the invited email can accept.
 */
export default function InvitePage({ params }: PageProps<'/invite/[token]'>) {
  return (
    <main className="flex min-h-dvh flex-col items-center px-4 pt-10 pb-16 sm:pt-14">
      <header className="mb-8 flex items-center gap-3">
        <span className="bg-primary text-primary-foreground flex size-10 items-center justify-center rounded-xl shadow-md">
          <Flame className="size-6" fill="currentColor" />
        </span>
        <span className="font-heading text-headline-lg text-on-surface">
          Tribal
        </span>
      </header>
      <Suspense>
        <Invite params={params} />
      </Suspense>
    </main>
  )
}

async function Invite({
  params,
}: {
  params: PageProps<'/invite/[token]'>['params']
}) {
  const { token } = await params
  const invite = await readInviteLink(token)
  const viewer = await getViewer()

  if (invite.status === 'invalid') {
    return (
      <Message title="This invite link doesn’t work">
        It may have been copied wrong. Ask whoever invited you to send it again.
      </Message>
    )
  }
  if (invite.status === 'expired') {
    return (
      <Message title="This invite has expired">
        Invite links last 4 weeks. Ask{' '}
        {invite.inviterName ?? 'whoever invited you'} to send you a new one to{' '}
        {invite.circleName}.
      </Message>
    )
  }
  if (invite.status === 'accepted') {
    if (viewer && (await isViewerInCircle(BigInt(invite.circleId)))) {
      redirect(`/c/${invite.circleId}`)
    }
    return (
      <Message title="This invite has been used">
        Someone has already joined {invite.circleName} with it. If that was you,
        sign in.
      </Message>
    )
  }

  if (viewer) {
    // Signed in as the invited email: join (the accept route does it).
    if ((await getViewerEmail()) === invite.email) {
      redirect(`/invite/${token}/accept`)
    }
    return (
      <Message title="This invite is for someone else">
        It’s for <strong className="text-on-surface">{invite.email}</strong>,
        but you’re signed in with a different account. Sign out, then open the
        link again to join {invite.circleName}.
        <SignOutAndRetry />
      </Message>
    )
  }

  return (
    <InviteJoin
      token={token}
      email={invite.email}
      circleName={invite.circleName}
      inviterName={invite.inviterName}
      googleEnabled={isGoogleEnabled}
    />
  )
}

function Message({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <Card
      variant="raised"
      className="w-full max-w-md items-center gap-3 p-8 text-center"
    >
      <h1 className="text-headline-sm text-on-surface">{title}</h1>
      <div className="text-body-md text-on-surface-variant flex flex-col items-center gap-4">
        {children}
      </div>
      <Link
        href="/"
        className="text-brand text-label-md mt-2 underline-offset-4 hover:underline"
      >
        Go to Tribal
      </Link>
    </Card>
  )
}
