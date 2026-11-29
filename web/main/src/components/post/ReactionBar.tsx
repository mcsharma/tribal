'use client'

import { MessageSquare } from 'lucide-react'
import type { PostDTO, ReactionStateDTO, UserSummaryDTO } from '@/lib/dal/dto'
import { REACTIONS } from '@/lib/reactions'
import { cn } from '@/lib/utils'
import { useReaction } from '@/components/feedback/useReaction'
import { ReactToggle } from '@/components/feedback/ReactionPicker'

/**
 * A post's actions and counts: Love (or your reaction; hold it for the
 * others), comments, and who reacted ("You, Elena + 4").
 */
export function ReactionBar({
  post,
  viewer,
  onChange,
  discussionOpen,
  onToggleDiscussion,
}: {
  post: PostDTO
  viewer: UserSummaryDTO
  onChange: (state: ReactionStateDTO) => void
  discussionOpen: boolean
  onToggleDiscussion: () => void
}) {
  const { state, react } = useReaction(post.targetId, post, onChange)

  // The server's list, adjusted for the viewer's (possibly optimistic)
  // reaction so "You" appears and disappears instantly.
  const reacted = state.viewerReaction !== null
  const others = post.reactors.filter((r) => r.id !== viewer.id)
  const names = [
    ...(reacted ? ['You'] : []),
    ...others.map((r) => r.name.split(' ')[0]!),
  ].slice(0, 3)
  const more = state.reactionCount - names.length

  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2.5 sm:px-4">
      <div className="flex items-center gap-0.5">
        <ReactToggle
          current={state.viewerReaction}
          count={state.reactionCount}
          onReact={react}
        />
        <button
          type="button"
          aria-label={`Comments (${post.commentCount})`}
          aria-expanded={discussionOpen}
          onClick={onToggleDiscussion}
          className={cn(
            iconButton,
            'gap-1 px-2',
            discussionOpen && 'text-brand',
          )}
        >
          <MessageSquare className="size-5" />
          {post.commentCount > 0 && <span>{post.commentCount}</span>}
        </button>
      </div>

      {state.reactionCount > 0 && (
        <span className="bg-surface-container-low border-outline-variant/40 flex min-w-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-label-sm">
          <span aria-hidden className="shrink-0 tracking-tighter">
            {state.topReactions.map((t) => REACTIONS[t].emoji).join('')}
          </span>
          <span className="truncate">
            {names.join(', ')}
            {more > 0 && ` + ${more}`}
          </span>
        </span>
      )}
    </div>
  )
}

const iconButton =
  'text-on-surface-variant hover:bg-surface-container focus-visible:ring-ring/30 inline-flex h-8 min-w-8 items-center justify-center rounded-full text-label-md transition-colors outline-none focus-visible:ring-[3px]'
