'use client'

import { useState } from 'react'
import type { PostDTO, UserSummaryDTO } from '@/lib/dal/dto'
import { formatDateTime, formatWhen } from '@/lib/format'
import { UserAvatar } from '@/components/UserAvatar'
import { Discussion } from '@/components/feedback/Discussion'
import { PostMedia } from './PostMedia'
import { ReactionBar } from './ReactionBar'

/**
 * One post: author bubble, text, photos and videos, reactions, and its discussion —
 * a preview (top comment and its top reply) until opened.
 */
export function PostCard({
  post,
  viewer,
  onUpdate,
}: {
  post: PostDTO
  viewer: UserSummaryDTO
  /** Patches this post in the feed's cache (reactions, comments). */
  onUpdate: (postId: string, patch: Partial<PostDTO>) => void
}) {
  const [discussionOpen, setDiscussionOpen] = useState(false)
  const update = (patch: Partial<PostDTO>) => onUpdate(post.id, patch)

  return (
    <article className="flex gap-3" data-post-id={post.id}>
      <UserAvatar
        user={post.author}
        className="ring-primary/25 mt-1 hidden shrink-0 ring-2 sm:flex"
      />
      <div className="bg-surface-container-lowest dark:bg-surface-container-low border-outline-variant/30 min-w-0 flex-1 overflow-hidden rounded-2xl border shadow-sm sm:rounded-tl-sm">
        <header className="border-surface-container mx-4 flex items-center gap-2.5 border-b py-3 sm:mx-5">
          <UserAvatar user={post.author} size="sm" className="sm:hidden" />
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
            <span className="text-content text-on-surface truncate font-semibold">
              {post.author.name}
            </span>
            <time
              dateTime={post.createdAt}
              title={formatDateTime(post.createdAt)}
              suppressHydrationWarning
              className="text-label-sm text-outline font-medium"
            >
              {formatWhen(post.createdAt)}
            </time>
          </div>
        </header>

        {post.body && (
          <p className="text-ink text-content mx-4 mt-3 break-words whitespace-pre-wrap sm:mx-5">
            {post.body}
          </p>
        )}
        {post.media.length > 0 && (
          <div className="mt-3">
            <PostMedia media={post.media} />
          </div>
        )}

        <ReactionBar
          post={post}
          viewer={viewer}
          onChange={update}
          discussionOpen={discussionOpen}
          onToggleDiscussion={() => setDiscussionOpen((open) => !open)}
        />
        <Discussion
          post={post}
          viewer={viewer}
          open={discussionOpen}
          onOpenChange={setDiscussionOpen}
          onUpdate={update}
        />
      </div>
    </article>
  )
}

export function PostCardSkeleton() {
  return (
    <div className="flex gap-3">
      <div className="bg-surface-container-high mt-1 hidden size-10 shrink-0 animate-pulse rounded-full sm:block" />
      <div className="bg-surface-container-lowest dark:bg-surface-container-low flex-1 animate-pulse rounded-2xl p-5 shadow-sm">
        <div className="bg-surface-container-high mb-4 h-4 w-40 rounded" />
        <div className="bg-surface-container-high mb-2 h-4 w-full rounded" />
        <div className="bg-surface-container-high h-4 w-2/3 rounded" />
      </div>
    </div>
  )
}
