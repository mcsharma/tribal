import type { Metadata } from 'next'
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { ArrowRight, NotebookPen, UserPlus } from 'lucide-react'
import { parseSnowflake } from '@tribal/db'
import { getCircleForViewer, getCircleMembers } from '@/lib/dal/circles'
import type { CircleMemberDTO } from '@/lib/dal/dto'
import { formatDate } from '@/lib/format'
import { UserAvatar } from '@/components/UserAvatar'

export async function generateMetadata({
  params,
}: PageProps<'/c/[circleId]/members'>): Promise<Metadata> {
  const circleId = parseSnowflake((await params).circleId)
  const circle = circleId === null ? null : await getCircleForViewer(circleId)
  return { title: circle ? `Members · ${circle.name}` : 'Not found' }
}

/**
 * The Members tab: a card per member (oldest first), then a card for adding
 * someone. Adding itself is the header's "Add member" button for now; the
 * card's button does nothing yet.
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
  const members = circleId === null ? null : await getCircleMembers(circleId)
  if (!members) notFound()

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
        <AddSomeoneCard />
      </ul>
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

/** Not wired up yet: the header's "Add member" button is the way for now. */
function AddSomeoneCard() {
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
      <button
        type="button"
        className="border-primary/20 text-label-md text-brand hover:bg-primary/5 mt-2 flex items-center gap-1.5 rounded-full border px-4 py-1.5 transition-colors"
      >
        Add by username or email
        <ArrowRight className="size-3.5" />
      </button>
    </li>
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
