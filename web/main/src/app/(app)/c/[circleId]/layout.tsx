import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { Lock } from 'lucide-react'
import { parseSnowflake } from '@tribal/db'
import { getCircleForViewer } from '@/lib/dal/circles'
import { RememberCircle } from '@/components/circle/RememberCircle'
import { AddMemberButton } from '@/components/circle/AddMemberButton'

/**
 * Shared header for a circle's pages (the Updates/Members tabs live in the
 * nav bar). Non-members get the 404 page — circles are secret, so there's
 * no "you don't have access" page that would confirm a circle exists.
 */
export default function CircleLayout({
  params,
  children,
}: LayoutProps<'/c/[circleId]'>) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense
        fallback={
          <div className="bg-surface-container-high h-[200px] animate-pulse rounded-2xl" />
        }
      >
        <CircleHero params={params} />
      </Suspense>
      {children}
    </div>
  )
}

async function CircleHero({
  params,
}: {
  params: LayoutProps<'/c/[circleId]'>['params']
}) {
  const circleId = parseSnowflake((await params).circleId)
  const circle = circleId === null ? null : await getCircleForViewer(circleId)
  if (!circle) notFound()

  return (
    <section className="relative flex min-h-[200px] flex-col justify-between gap-10 overflow-hidden rounded-2xl p-5 shadow-sm sm:p-6">
      <RememberCircle circleId={circle.id} />
      {circle.coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={circle.coverUrl}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        // No cover photo: a warm terracotta-to-ember gradient.
        <div className="absolute inset-0 bg-[radial-gradient(120%_120%_at_0%_0%,#c8643c_0%,#9f3c16_45%,#4a2418_100%)]" />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/10" />

      <span className="relative inline-flex w-fit items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3 py-1 text-label-sm text-white/90 backdrop-blur-md">
        <Lock className="size-3.5 text-[#fcba5f]" />
        Private circle ·{' '}
        {circle.memberCount === 1
          ? '1 member'
          : `${circle.memberCount} members`}
      </span>
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-headline-lg text-white drop-shadow-sm">
            {circle.name}
          </h1>
          {circle.description && (
            <p className="max-w-xl text-white/85 drop-shadow-sm">
              {circle.description}
            </p>
          )}
        </div>
        <AddMemberButton circleId={circle.id} circleName={circle.name} />
      </div>
    </section>
  )
}
