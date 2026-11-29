import type { Metadata } from 'next'
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { parseSnowflake } from '@tribal/db'
import { getCircleForViewer, getCircleMembers } from '@/lib/dal/circles'
import { formatMonthYear } from '@/lib/format'
import { AddMemberForm } from '@/components/circle/AddMemberForm'
import { UserAvatar } from '@/components/UserAvatar'

export async function generateMetadata({
  params,
}: PageProps<'/c/[circleId]/members'>): Promise<Metadata> {
  const circleId = parseSnowflake((await params).circleId)
  const circle = circleId === null ? null : await getCircleForViewer(circleId)
  return { title: circle ? `Members · ${circle.name}` : 'Not found' }
}

export default function MembersPage({
  params,
}: PageProps<'/c/[circleId]/members'>) {
  return (
    <Suspense
      fallback={<div className="h-48 animate-pulse rounded-lg bg-muted" />}
    >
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
    <section className="bg-surface-container-lowest dark:bg-surface-container-low border-outline-variant/30 mx-auto flex w-full max-w-2xl flex-col gap-5 rounded-2xl border p-5 shadow-sm">
      <AddMemberForm circleId={circleId!.toString()} />
      <ul className="divide-surface-container flex flex-col divide-y">
        {members.map((m) => (
          <li key={m.user.id} className="flex items-center gap-3 py-3">
            <UserAvatar user={m.user} />
            <div className="min-w-0">
              <p className="text-label-lg">{m.user.name}</p>
              <p
                className="text-body-sm text-on-surface-variant"
                suppressHydrationWarning
              >
                @{m.user.username} · joined {formatMonthYear(m.joinedAt)}
                {m.addedBy && ` · added by ${m.addedBy.name}`}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
