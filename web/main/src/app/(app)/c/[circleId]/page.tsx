import type { Metadata } from 'next'
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { parseSnowflake } from '@tribal/db'
import { getViewer } from '@/lib/dal/session'
import { getCircleForViewer } from '@/lib/dal/circles'
import { getCircleFeedPage } from '@/lib/dal/posts'
import { UserAvatar } from '@/components/UserAvatar'
import { Composer } from '@/components/feed/Composer'
import { FeedList } from '@/components/feed/FeedList'
import { PostCardSkeleton } from '@/components/post/PostCard'

/**
 * A circle's feed ("Updates"): every member's posts, newest first, each with
 * its discussion in preview, and a composer floating at the bottom. The
 * first page renders on the server; FeedList takes over in the browser.
 */
export async function generateMetadata({
  params,
}: PageProps<'/c/[circleId]'>): Promise<Metadata> {
  const circleId = parseSnowflake((await params).circleId)
  const circle = circleId === null ? null : await getCircleForViewer(circleId)
  return { title: circle?.name ?? 'Not found' }
}

export default function CirclePage({ params }: PageProps<'/c/[circleId]'>) {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <CircleFeed params={params} />
    </Suspense>
  )
}

async function CircleFeed({
  params,
}: {
  params: PageProps<'/c/[circleId]'>['params']
}) {
  const circleId = parseSnowflake((await params).circleId)
  if (circleId === null) notFound()
  const [viewer, circle, firstPage] = await Promise.all([
    getViewer(),
    getCircleForViewer(circleId),
    getCircleFeedPage(circleId),
  ])
  if (!viewer || !circle || !firstPage) notFound()

  return (
    <>
      {/* The composer heads the feed, shaped like a post: your avatar, then
          the card. */}
      <div className="mx-auto flex w-full max-w-feed gap-3">
        <UserAvatar
          user={viewer}
          className="ring-primary/25 mt-1 hidden shrink-0 ring-2 sm:flex"
        />
        <Composer
          circleId={circle.id}
          circleName={circle.name}
          memberCount={circle.memberCount}
        />
      </div>
      <FeedList circleId={circle.id} viewer={viewer} initialPage={firstPage} />
    </>
  )
}

function FeedSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-feed flex-col gap-6">
      <PostCardSkeleton />
      <PostCardSkeleton />
    </div>
  )
}
