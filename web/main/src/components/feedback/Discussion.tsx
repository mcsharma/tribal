'use client'

import { useRef, useState, useTransition } from 'react'
import useSWRInfinite from 'swr/infinite'
import {
  ArrowDown,
  ChevronUp,
  MessagesSquare,
  SendHorizontal,
} from 'lucide-react'
import { addCommentAction } from '@/lib/actions/comments'
import type {
  CommentDTO,
  CommentPageDTO,
  CommentSortDTO,
  PostDTO,
  ReactionStateDTO,
  UserSummaryDTO,
} from '@/lib/dal/dto'
import { REACTIONS } from '@/lib/reactions'
import { formatDateTime, formatWhen } from '@/lib/format'
import { cn } from '@/lib/utils'
import { UserAvatar } from '@/components/UserAvatar'
import { useReaction } from './useReaction'
import { ReactToggle } from './ReactionPicker'

// A post's discussion. It and each comment in it have two states:
//
//   Discussion, preview (the feed default): the top comment, showing its
//     top reply.
//   Discussion, expanded: comments 3 at a time, each in preview (its reply
//     count, no replies), "N more comments", and a comment box.
//   Comment, expanded: its replies 3 at a time, "View N more replies".
//
// A comment's reply box is separate: Reply opens just the box, without
// loading the replies.
//
// "Top" = most reactions, ties newest first ("Popular"); the toggle in the
// expanded header switches comments and replies to newest first ("Recent").
// The preview is computed with the feed page (PostDTO.previewComment); the
// expanded lists are fetched page by page from
// /api/feedback/[targetId]/comments.
//
// Comments and replies are chat-style bubbles with their reaction count
// pinned to the corner; replies, the "View N replies" link and the reply box
// hang off a thread line from the comment's avatar. Only the controls are
// interactive: Reply opens the reply box, the link shows the replies, and
// the heart reacts (hold it for the other reactions).

type Patch = Partial<CommentDTO>

export function Discussion({
  post,
  viewer,
  open,
  onOpenChange,
  onUpdate,
}: {
  post: PostDTO
  viewer: UserSummaryDTO
  open: boolean
  onOpenChange: (open: boolean) => void
  onUpdate: (patch: Partial<PostDTO>) => void
}) {
  const [sort, setSort] = useState<CommentSortDTO>('popular')
  // Comments showing their replies, and comments with an open reply box.
  // The two are independent: Reply opens just the box.
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
  const [composing, setComposing] = useState<ReadonlySet<string>>(new Set())

  const expandComment = (id: string) => {
    setExpanded((set) => with_(set, id))
    onOpenChange(true)
  }
  const comment = {
    expanded,
    composing,
    expand: expandComment,
    collapse: (id: string) => setExpanded((set) => without(set, id)),
    reply: (id: string) => setComposing((set) => with_(set, id)),
    closeReply: (id: string) => setComposing((set) => without(set, id)),
  }

  // Keep the preview in step with changes made anywhere in the discussion.
  const preview = post.previewComment
  const patchPreview = (id: string, patch: Patch) => {
    if (!preview) return
    if (preview.id === id) {
      onUpdate({ previewComment: { ...preview, ...patch } })
    } else if (preview.topReply?.id === id) {
      onUpdate({
        previewComment: {
          ...preview,
          topReply: { ...preview.topReply, ...patch },
        },
      })
    }
  }

  if (!open) {
    if (!preview) return null
    return (
      <div className="border-surface-container mx-4 border-t pt-3 pb-4 sm:mx-5">
        <CommentCard
          comment={preview}
          postAuthorId={post.author.id}
          viewer={viewer}
          sort={sort}
          topReply={preview.topReply}
          composing={composing.has(preview.id)}
          onShowReplies={() => expandComment(preview.id)}
          onReply={() => comment.reply(preview.id)}
          onCloseReply={() => comment.closeReply(preview.id)}
          onPatch={patchPreview}
        />
      </div>
    )
  }

  return (
    <ExpandedDiscussion
      post={post}
      viewer={viewer}
      sort={sort}
      onSortChange={setSort}
      comment={comment}
      onCollapse={() => onOpenChange(false)}
      onPatchPreview={patchPreview}
      onUpdate={onUpdate}
    />
  )
}

function ExpandedDiscussion({
  post,
  viewer,
  sort,
  onSortChange,
  comment: state,
  onCollapse,
  onPatchPreview,
  onUpdate,
}: {
  post: PostDTO
  viewer: UserSummaryDTO
  sort: CommentSortDTO
  onSortChange: (sort: CommentSortDTO) => void
  /** Which comments are expanded or replying, and changing that. */
  comment: CommentStates
  onCollapse: () => void
  onPatchPreview: (id: string, patch: Patch) => void
  onUpdate: (patch: Partial<PostDTO>) => void
}) {
  const list = useCommentPages(post.targetId, sort)

  const patchComment = (id: string, patch: Patch) => {
    list.patch(id, patch)
    onPatchPreview(id, patch)
  }

  return (
    <section
      aria-label="Comments"
      className="border-surface-container mx-4 flex flex-col gap-2 border-t pt-3 pb-4 sm:mx-5"
    >
      {/* With no comments yet there's nothing to count or sort: just the
          box. (The post's comment button closes it again.) */}
      {post.commentCount > 0 && (
        <div className="mb-1 flex items-center justify-between gap-3">
          <button
            type="button"
            aria-expanded
            onClick={onCollapse}
            className="text-label-lg text-on-surface hover:text-brand flex items-center gap-2 transition-colors"
          >
            <MessagesSquare className="text-brand size-[18px]" />
            Comments ({post.commentCount})
            <ChevronUp className="text-brand size-4" />
            <span className="sr-only">Collapse comments</span>
          </button>
          <SortToggle value={sort} onChange={onSortChange} />
        </div>
      )}

      {list.isLoading && post.commentCount > 0 && <CommentSkeleton />}
      {list.error && (
        <p className="text-danger-foreground text-body-sm">
          Couldn’t load comments.
        </p>
      )}
      {list.comments.map((comment) => (
        <CommentCard
          key={comment.id}
          comment={comment}
          postAuthorId={post.author.id}
          viewer={viewer}
          sort={sort}
          expanded={state.expanded.has(comment.id)}
          composing={state.composing.has(comment.id)}
          onShowReplies={() => state.expand(comment.id)}
          onHideReplies={() => state.collapse(comment.id)}
          onReply={() => state.reply(comment.id)}
          onCloseReply={() => state.closeReply(comment.id)}
          onPatch={patchComment}
        />
      ))}

      {list.hasMore && (
        <MoreButton
          loading={list.isLoadingMore}
          onClick={list.loadMore}
          label={moreCommentsLabel(post.commentCount - list.comments.length)}
        />
      )}

      <CommentBox
        className="mt-1"
        targetId={post.targetId}
        viewer={viewer}
        label="Write a comment…"
        onAdded={(comment, commentCount) => {
          list.append(comment)
          onUpdate({
            commentCount,
            previewComment: post.previewComment ?? {
              ...comment,
              topReply: null,
            },
          })
        }}
      />
    </section>
  )
}

type CommentStates = {
  expanded: ReadonlySet<string>
  composing: ReadonlySet<string>
  expand: (id: string) => void
  collapse: (id: string) => void
  reply: (id: string) => void
  closeReply: (id: string) => void
}

const with_ = (set: ReadonlySet<string>, id: string) => new Set(set).add(id)
const without = (set: ReadonlySet<string>, id: string) => {
  const next = new Set(set)
  next.delete(id)
  return next
}

/**
 * A comment, and under it on a thread line:
 *   - its replies: when expanded, page by page ("View N more replies");
 *     otherwise the top reply (in the discussion preview only) and any the
 *     viewer just posted, then "View N replies" for the rest;
 *   - its reply box, while open (Reply opens it; Escape on an empty box
 *     closes it). Opening it doesn't load the replies.
 */
function CommentCard({
  comment,
  postAuthorId,
  viewer,
  sort,
  topReply = null,
  expanded = false,
  composing,
  onShowReplies,
  onHideReplies,
  onReply,
  onCloseReply,
  onPatch,
}: {
  comment: CommentDTO
  postAuthorId: string
  viewer: UserSummaryDTO
  sort: CommentSortDTO
  /** The one reply shown under it in the discussion preview. */
  topReply?: CommentDTO | null
  expanded?: boolean
  composing: boolean
  onShowReplies: () => void
  onHideReplies?: () => void
  onReply: () => void
  onCloseReply: () => void
  onPatch: (id: string, patch: Patch) => void
}) {
  const { state, react } = useReaction(comment.targetId, comment, (next) =>
    onPatch(comment.id, next),
  )
  const list = useCommentPages(comment.targetId, sort, expanded)
  // Replies the viewer posted while the rest were hidden.
  const [posted, setPosted] = useState<CommentDTO[]>([])
  const replyInput = useRef<HTMLInputElement>(null)

  const patchReply = (id: string, patch: Patch) => {
    list.patch(id, patch)
    setPosted((replies) =>
      replies.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    )
    onPatch(id, patch)
  }

  const shown = expanded
    ? list.comments
    : [...(topReply ? [topReply] : []), ...posted]
  const hidden = comment.replyCount - shown.length
  const hasThread =
    shown.length > 0 || hidden > 0 || composing || (expanded && list.isLoading)

  return (
    <div data-comment-id={comment.id} className="flex flex-col">
      <div className="flex items-stretch gap-2.5">
        {/* The avatar, and the start of the thread line below it. */}
        <div className="flex shrink-0 flex-col items-center">
          <UserAvatar user={comment.author} size="sm" className="mt-0.5" />
          {hasThread && (
            <span
              aria-hidden
              className="border-outline-variant/50 mt-1 w-0 flex-1 border-l-2"
            />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <Bubble
            comment={comment}
            state={state}
            isPostAuthor={comment.author.id === postAuthorId}
          />
          <div className="flex items-center gap-1 px-1.5 pt-1">
            <ReactToggle
              size="sm"
              showCount={false}
              current={state.viewerReaction}
              count={state.reactionCount}
              onReact={react}
            />
            {comment.canReply && (
              <button
                type="button"
                aria-expanded={composing}
                onClick={() => {
                  // Already open: close it if empty, else move to it.
                  if (!composing) onReply()
                  else if (!replyInput.current?.value) onCloseReply()
                  else replyInput.current.focus()
                }}
                className={actionLink}
              >
                Reply
              </button>
            )}
            {expanded && onHideReplies && (
              <button
                type="button"
                aria-expanded
                onClick={onHideReplies}
                className={actionLink}
              >
                Hide replies
              </button>
            )}
          </div>
        </div>
      </div>

      {hasThread && (
        <Thread>
          {shown.map((reply) => (
            <ReplyCard
              key={reply.id}
              reply={reply}
              postAuthorId={postAuthorId}
              onPatch={patchReply}
            />
          ))}
          {expanded && list.isLoading && (
            <div className={THREAD_LINE}>
              <CommentSkeleton />
            </div>
          )}
          {expanded && list.error && (
            <p
              className={cn(THREAD_LINE, 'text-danger-foreground text-body-sm')}
            >
              Couldn’t load replies.
            </p>
          )}
          {expanded
            ? list.hasMore && (
                <ThreadLink
                  onClick={list.loadMore}
                  disabled={list.isLoadingMore}
                >
                  {list.isLoadingMore
                    ? 'Loading…'
                    : viewRepliesLabel(hidden, true)}
                </ThreadLink>
              )
            : hidden > 0 && (
                <ThreadLink
                  aria-expanded={false}
                  onClick={() => {
                    setPosted([])
                    onShowReplies()
                  }}
                >
                  {viewRepliesLabel(hidden, shown.length > 0)}
                </ThreadLink>
              )}
          {composing && (
            // The thread ends by curving into the viewer's avatar (32px,
            // centred on the 40px field: 20px down).
            <CommentBox
              className={cn(THREAD_ITEM, 'after:h-5')}
              inputRef={replyInput}
              targetId={comment.targetId}
              viewer={viewer}
              label={`Reply to ${comment.author.name.split(' ')[0]}…`}
              autoFocus
              onCancel={onCloseReply}
              onAdded={(reply, replyCount) => {
                if (expanded) list.append(reply)
                else setPosted((replies) => [...replies, reply])
                onPatch(comment.id, { replyCount })
              }}
            />
          )}
        </Thread>
      )}
    </div>
  )
}

const actionLink =
  'text-label-sm text-on-surface-variant hover:text-brand px-1.5 font-medium transition-colors'

function ReplyCard({
  reply,
  postAuthorId,
  onPatch,
}: {
  reply: CommentDTO
  postAuthorId: string
  onPatch: (id: string, patch: Patch) => void
}) {
  const { state, react } = useReaction(reply.targetId, reply, (next) =>
    onPatch(reply.id, next),
  )
  return (
    <div
      data-comment-id={reply.id}
      className={cn(THREAD_ITEM, 'flex items-start gap-2')}
    >
      <UserAvatar
        user={reply.author}
        size="xs"
        className="mt-0.5 size-7 shrink-0"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Bubble
          comment={reply}
          state={state}
          isPostAuthor={reply.author.id === postAuthorId}
          small
        />
        <div className="px-1 pt-1">
          <ReactToggle
            size="sm"
            showCount={false}
            current={state.viewerReaction}
            count={state.reactionCount}
            onReact={react}
          />
        </div>
      </div>
    </div>
  )
}

/**
 * The speech bubble: name and time, the text, and a badge on the bottom
 * corner with the top reactions and the count (when there are any).
 */
function Bubble({
  comment,
  state,
  isPostAuthor,
  small = false,
  className,
}: {
  comment: CommentDTO
  state: ReactionStateDTO
  isPostAuthor: boolean
  small?: boolean
  className?: string
}) {
  const emojis = state.topReactions.length
    ? state.topReactions.map((t) => REACTIONS[t].emoji).join('')
    : REACTIONS.LOVE.emoji
  return (
    <div
      className={cn(
        'relative self-start',
        small ? 'max-w-[95%]' : 'max-w-[92%]',
      )}
    >
      <div
        className={cn(
          'bg-surface-container-low dark:bg-surface-container rounded-2xl rounded-tl-sm shadow-xs transition-colors',
          small ? 'px-3.5 py-2' : 'px-4 py-2.5',
          className,
        )}
      >
        <Byline
          author={comment.author}
          createdAt={comment.createdAt}
          isPostAuthor={isPostAuthor}
        />
        <p className="text-ink text-content mt-0.5 break-words whitespace-pre-wrap">
          {comment.body}
        </p>
      </div>
      {state.reactionCount > 0 && (
        <span className="bg-surface-container-lowest dark:bg-surface-container-high border-outline-variant/30 text-on-surface-variant absolute right-2 -bottom-2 flex items-center gap-1 rounded-full border px-1.5 py-px text-[11px] leading-4 font-medium shadow-xs">
          <span aria-hidden className="text-[10px] tracking-tighter">
            {emojis}
          </span>
          {state.reactionCount}
          <span className="sr-only">
            {state.reactionCount === 1 ? ' reaction' : ' reactions'}
          </span>
        </span>
      )}
    </div>
  )
}

// Replies sit in a thread: a line drops from the comment's avatar and curves
// into each reply's avatar, and (when the comment is expanded) on into the
// viewer's avatar by the reply box, where it ends. The line's x lines up with
// the centre of the comment avatar (32px); the curve's height with the centre
// of the reply avatar (28px, 2px from the top).
//
// THREAD_LINE carries the line down past an item, across the gap-2, to the
// next one (none after the last); THREAD_ITEM adds the curve into the item's
// avatar.
const THREAD_INDENT = 'ml-[15px] pl-6'
const THREAD_LINE =
  'relative before:pointer-events-none before:absolute before:top-0 before:-bottom-2 before:-left-6 before:border-l-2 before:border-outline-variant/50 last:before:hidden'
const THREAD_ITEM = cn(
  THREAD_LINE,
  'after:pointer-events-none after:absolute after:top-0 after:-left-6 after:h-4 after:w-6 after:rounded-bl-xl after:border-b-2 after:border-l-2 after:border-outline-variant/50',
)

/** Thread items, below the comment; the line runs on from its avatar. */
function Thread({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={cn(
        THREAD_INDENT,
        'before:border-outline-variant/50 relative flex flex-col gap-2 pt-2 before:absolute before:top-0 before:left-0 before:h-2 before:border-l-2',
      )}
    >
      {children}
    </div>
  )
}

/** A link on the thread ("View 5 replies"), curving in at its text. */
function ThreadLink({ className, ...props }: React.ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={cn(
        THREAD_ITEM,
        'text-label-md text-on-surface-variant hover:text-brand flex h-6 w-fit items-center font-semibold transition-colors after:h-3 disabled:opacity-60',
        className,
      )}
      {...props}
    />
  )
}

function Byline({
  author,
  createdAt,
  isPostAuthor,
}: {
  author: UserSummaryDTO
  createdAt: string
  isPostAuthor: boolean
}) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-x-3">
      <span
        className={cn(
          'text-label-md truncate font-semibold',
          isPostAuthor ? 'text-brand' : 'text-on-surface',
        )}
        title={isPostAuthor ? 'Posted this' : undefined}
      >
        {author.name}
      </span>
      <time
        dateTime={createdAt}
        title={formatDateTime(createdAt)}
        suppressHydrationWarning
        className="text-label-sm text-outline shrink-0 font-normal"
      >
        {formatWhen(createdAt)}
      </time>
    </div>
  )
}

function SortToggle({
  value,
  onChange,
}: {
  value: CommentSortDTO
  onChange: (sort: CommentSortDTO) => void
}) {
  return (
    <div
      role="group"
      aria-label="Sort comments"
      className="bg-surface-container-low border-outline-variant/40 flex rounded-full border p-0.5"
    >
      {(['popular', 'recent'] as const).map((sort) => (
        <button
          key={sort}
          type="button"
          aria-pressed={value === sort}
          onClick={() => onChange(sort)}
          className={cn(
            'text-label-sm text-on-surface-variant hover:text-on-surface h-6 rounded-full px-2.5 transition-colors',
            value === sort &&
              'bg-surface-container-lowest dark:bg-surface-container-high text-brand hover:text-brand shadow-sm',
          )}
        >
          {sort === 'popular' ? 'Popular' : 'Recent'}
        </button>
      ))}
    </div>
  )
}

function MoreButton({
  label,
  loading,
  onClick,
}: {
  label: string
  loading: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="text-label-md text-brand flex w-fit items-center gap-1 hover:underline disabled:opacity-60"
    >
      <ArrowDown className="size-3.5" />
      {loading ? 'Loading…' : label}
    </button>
  )
}

/** Comment or reply box: avatar, a rounded field, a round send button. */
function CommentBox({
  targetId,
  viewer,
  label,
  autoFocus = false,
  className,
  inputRef,
  onCancel,
  onAdded,
}: {
  targetId: string
  viewer: UserSummaryDTO
  label: string
  autoFocus?: boolean
  className?: string
  inputRef?: React.Ref<HTMLInputElement>
  /** Escape on an empty box. */
  onCancel?: () => void
  /** The new comment and the target's new comment count. */
  onAdded: (comment: CommentDTO, count: number) => void
}) {
  const [body, setBody] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function submit(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const result = await addCommentAction(targetId, body)
      if (!result.ok) {
        setError(result.error)
        return
      }
      setError(null)
      setBody('')
      onAdded(result.comment, result.commentCount)
    })
  }

  return (
    <form onSubmit={submit} className={cn('flex flex-col gap-1', className)}>
      <div className="flex items-center gap-2.5">
        <UserAvatar user={viewer} size="sm" className="shrink-0" />
        <div className="relative min-w-0 flex-1">
          <input
            ref={inputRef}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && !body && onCancel) onCancel()
            }}
            placeholder={label}
            aria-label={label}
            aria-invalid={error ? true : undefined}
            maxLength={2000}
            disabled={isPending}
            autoFocus={autoFocus}
            className="bg-surface-container-lowest dark:bg-surface-container-low border-outline-variant/40 text-content text-on-surface placeholder:text-on-surface-variant/70 focus-visible:ring-ring/25 h-10 w-full rounded-full border pr-11 pl-4 transition-[border-color,box-shadow] outline-none focus-visible:border-transparent focus-visible:ring-[3px]"
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={isPending || !body.trim()}
            className="bg-primary text-primary-foreground hover:bg-primary-hover absolute top-1 right-1 flex size-8 items-center justify-center rounded-full transition-colors disabled:opacity-40"
          >
            <SendHorizontal className="size-4" />
          </button>
        </div>
      </div>
      {error && (
        <p className="text-danger-foreground text-body-sm pl-10">{error}</p>
      )}
    </form>
  )
}

function CommentSkeleton() {
  return (
    <div className="bg-surface-container-low/70 h-16 w-3/4 animate-pulse rounded-2xl rounded-tl-sm" />
  )
}

/**
 * Comments (or replies) on a target, a page at a time, in `sort` order.
 * The sort is part of the SWR key, so each order is cached separately and
 * switching back is instant. Pages can overlap when counts change between
 * loads (see listComments), so the flattened list is deduped. Nothing is
 * fetched while `enabled` is off.
 */
function useCommentPages(
  targetId: string,
  sort: CommentSortDTO,
  enabled = true,
) {
  const base = `/api/feedback/${targetId}/comments?sort=${sort}`
  const { data, error, isLoading, isValidating, size, setSize, mutate } =
    useSWRInfinite<CommentPageDTO>(
      (index, previous: CommentPageDTO | null) => {
        if (!enabled) return null
        if (index === 0) return base
        if (!previous?.nextCursor) return null
        return `${base}&cursor=${encodeURIComponent(previous.nextCursor)}`
      },
      { revalidateFirstPage: false },
    )

  const seen = new Set<string>()
  const comments = (data ?? [])
    .flatMap((page) => page.comments)
    .filter((c) => !seen.has(c.id) && seen.add(c.id))

  return {
    comments,
    error,
    isLoading,
    isLoadingMore: isValidating && size > (data?.length ?? 0),
    hasMore: Boolean(data?.at(-1)?.nextCursor),
    loadMore: () => setSize(size + 1),
    /** Updates one comment in place (reactions, reply count). */
    patch: (id: string, patch: Patch) =>
      mutate(
        (pages) =>
          pages?.map((page) => ({
            ...page,
            comments: page.comments.map((c) =>
              c.id === id ? { ...c, ...patch } : c,
            ),
          })),
        { revalidate: false },
      ),
    /** Adds a new comment at the end of what's loaded. */
    append: (comment: CommentDTO) =>
      mutate(
        (pages) => {
          if (!pages?.length) return [{ comments: [comment], nextCursor: null }]
          const last = pages.at(-1)!
          return [
            ...pages.slice(0, -1),
            { ...last, comments: [...last.comments, comment] },
          ]
        },
        { revalidate: false },
      ),
  }
}

/** "View 1 reply", "View 5 replies", "View 4 more replies". */
const viewRepliesLabel = (n: number, more: boolean) =>
  `View ${n}${more ? ' more' : ''} ${n === 1 ? 'reply' : 'replies'}`

/** "1 more comment", "4 more comments". */
const moreCommentsLabel = (n: number) =>
  n > 0 ? `${n} more ${n === 1 ? 'comment' : 'comments'}` : 'More comments'
