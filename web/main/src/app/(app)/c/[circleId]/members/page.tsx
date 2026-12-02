import type { Metadata } from 'next'
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { MailPlus, NotebookPen, UserPlus } from 'lucide-react'
import { parseSnowflake } from '@tribal/db'
import { getCircleForViewer, getCircleMembers } from '@/lib/dal/circles'
import { getPendingInvites } from '@/lib/dal/invites'
import type { CircleMemberDTO, PendingInviteDTO } from '@/lib/dal/dto'
import { formatDate } from '@/lib/format'
import { UserAvatar } from '@/components/UserAvatar'
import { AddSomeoneButton } from '@/components/circle/AddSomeoneButton'
import { ResendInviteButton } from '@/components/circle/ResendInviteButton'

export async function generateMetadata({
  params,
}: PageProps<'/c/[circleId]/members'>): Promise<Metadata> {
  const circleId = parseSnowflake((await params).circleId)
  const circle = circleId === null ? null : await getCircleForViewer(circleId)
  return { title: circle ? `Members · ${circle.name}` : 'Not found' }
}

/**
 * The Members tab: a card per member (oldest first), a card for adding
 * someone (the same dialog as the header's "Add member"), and the invites
 * still waiting, which any member can resend.
 */
export default function MembersPage({
  params,
}: PageProps<'/c/[circleId]/members'>) {
  return (
    <Suspense fallback={<MembersSkeleton />}>
      <Members params={params} />
    </Suspense>
  )
}

async function Members({
  params,
}: {
  params: PageProps<'/c/[circleId]/members'>['params']
}) {
  const circleId = parseSnowflake((await params).circleId)
  const [members, invites, circle] =
    circleId === null
      ? [null, null, null]
      : await Promise.all([
          getCircleMembers(circleId),
          getPendingInvites(circleId),
          getCircleForViewer(circleId),
        ])
  if (!members || !invites || !circle) notFound()

  return (
    <section
      aria-labelledby="members-heading"
      className="max-w-feed mx-auto flex w-full flex-col gap-4"
    >
      <div className="flex items-center gap-3">
        <h2 id="members-heading" className="text-headline-sm">
          Members
        </h2>
        <span className="border-outline-variant/50 text-label-sm text-on-surface-variant rounded-full border px-2.5 py-0.5">
          {members.length === 1 ? '1 person' : `${members.length} people`}
        </span>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {members.map((m) => (
          <MemberCard key={m.user.id} member={m} />
        ))}
        <AddSomeoneCard circleId={circle.id} circleName={circle.name} />
      </ul>
      {invites.length > 0 && <PendingInvites invites={invites} />}
    </section>
  )
}

function MemberCard({ member: m }: { member: CircleMemberDTO }) {
  const since = formatDate(m.joinedAt)
  return (
    <li className="bg-surface-container-lowest dark:bg-surface-container-low border-outline-variant/30 flex flex-col rounded-2xl border p-5 shadow-sm">
      <UserAvatar user={m.user} size="xl" className="ring-primary/15 ring-4" />
      <h3 className="text-headline-sm text-on-surface mt-4 truncate">
        {m.user.name}
      </h3>
      <p className="text-on-surface-variant font-mono text-xs">
        @{m.user.username}
      </p>
      <p className="border-surface-container text-label-md text-on-surface-variant mt-4 flex items-center gap-2 border-t pt-3 font-normal">
        <NotebookPen className="text-brand size-4" />
        <span>
          <span className="text-on-surface font-semibold">{m.postCount}</span>{' '}
          {m.postCount === 1 ? 'post' : 'posts'}
        </span>
      </p>
      <p
        className="border-surface-container text-label-sm text-on-surface-variant mt-3 border-t pt-3 font-normal"
        suppressHydrationWarning
      >
        {m.isCreator
          ? `Started the circle · ${since}`
          : m.addedBy
            ? `Added by ${m.addedBy.name.split(' ')[0]} · Joined ${since}`
            : `Joined ${since}`}
      </p>
    </li>
  )
}

function AddSomeoneCard({
  circleId,
  circleName,
}: {
  circleId: string
  circleName: string
}) {
  return (
    <li className="border-outline-variant/60 flex min-h-56 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center">
      <span className="bg-primary/10 text-brand flex size-12 items-center justify-center rounded-xl">
        <UserPlus className="size-5" />
      </span>
      <h3 className="text-headline-sm text-on-surface mt-2">
        Add someone you know
      </h3>
      <p className="text-body-sm text-on-surface-variant max-w-60">
        Everyone in a circle sees everything shared in it.
      </p>
      <AddSomeoneButton circleId={circleId} circleName={circleName} />
    </li>
  )
}

/** Invites not accepted yet, newest first, each with Resend. */
function PendingInvites({ invites }: { invites: PendingInviteDTO[] }) {
  return (
    <section
      aria-labelledby="invites-heading"
      className="mt-4 flex flex-col gap-3"
    >
      <div className="flex items-center gap-3">
        <h2 id="invites-heading" className="text-headline-sm">
          Invited
        </h2>
        <span className="border-outline-variant/50 text-label-sm text-on-surface-variant rounded-full border px-2.5 py-0.5">
          {invites.length} waiting
        </span>
      </div>
      <ul className="bg-surface-container-lowest dark:bg-surface-container-low border-outline-variant/30 divide-surface-container divide-y rounded-2xl border shadow-sm">
        {invites.map((invite) => {
          return (
            <li
              key={invite.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3.5"
            >
              <span className="bg-primary/10 text-brand flex size-9 shrink-0 items-center justify-center rounded-full">
                <MailPlus className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-label-md text-on-surface truncate">
                  {invite.email}
                </p>
                <p
                  className="text-label-sm text-on-surface-variant font-normal"
                  suppressHydrationWarning
                >
                  {invite.invitedBy &&
                    `Invited by ${invite.invitedBy.split(' ')[0]} · `}
                  {invite.lastSentAt &&
                    `Sent ${formatDate(invite.lastSentAt)} · `}
                  {invite.expiresAt &&
                    (invite.expired
                      ? 'Link expired'
                      : `Link works until ${formatDate(invite.expiresAt)}`)}
                </p>
              </div>
              <ResendInviteButton inviteId={invite.id} />
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function MembersSkeleton() {
  return (
    <div className="max-w-feed mx-auto grid w-full gap-4 sm:grid-cols-2">
      {[0, 1].map((i) => (
        <div
          key={i}
          className="bg-surface-container-lowest dark:bg-surface-container-low h-56 animate-pulse rounded-2xl"
        />
      ))}
    </div>
  )
}
