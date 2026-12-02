import type { ReactionType } from '@/lib/reactions'

// DTOs — the only shapes that leave the server (to Client Components, JSON
// API responses, SWR caches). Database rows never cross that boundary
// directly: BigInt IDs become decimal strings, Dates become ISO strings,
// storage keys become signed URLs, and only the fields the UI needs are
// exposed.

export type UserSummaryDTO = {
  id: string
  name: string
  username: string
  image: string | null
}

export type CircleDTO = {
  id: string
  name: string
  memberCount: number
}

/** A circle as its own header shows it. */
export type CircleDetailDTO = CircleDTO & {
  description: string | null
  /** Signed URL of the cover photo (feed size), or null for the gradient. */
  coverUrl: string | null
}

export type CircleMemberDTO = {
  user: UserSummaryDTO
  /** Null for whoever started the circle (and if the adder was deleted). */
  addedBy: UserSummaryDTO | null
  joinedAt: string
  /** Posts they've made in this circle. */
  postCount: number
  /** Whether they started the circle. */
  isCreator: boolean
}

/** An invite to a circle not accepted yet (Members tab). */
export type PendingInviteDTO = {
  id: string
  email: string
  /** Who first invited them, if their account still exists. */
  invitedBy: string | null
  /** The latest invitation email: when it went out, and when its link expires. */
  lastSentAt: string | null
  expiresAt: string | null
  /** Whether even the latest link has expired (Resend makes a new one). */
  expired: boolean
}

export type PhotoDTO = {
  kind: 'photo'
  /** The photo's media ID — what the composer sends to attach it to a post. */
  id: string
  /** Signed URL of the feed-sized image (≤1080px). */
  url: string
  /** Signed URL of the full-sized image (≤2048px). */
  fullUrl: string
  width: number
  height: number
}

export type VideoStatusDTO = 'uploading' | 'processing' | 'ready' | 'failed'

export type VideoDTO = {
  kind: 'video'
  /** The video's media ID — what the composer sends to attach it. */
  id: string
  status: VideoStatusDTO
  /** Why it failed, when it did. */
  error: string | null
  /** Known once ready (width and height may stay null). */
  width: number | null
  height: number | null
  durationMs: number | null
  /** When ready: what the player needs. Signed, so only for viewers. */
  playback: {
    playbackId: string
    tokens: { playback: string; thumbnail: string; storyboard: string }
  } | null
}

/** A photo or a video, as attached to a post (in order). */
export type MediaDTO = PhotoDTO | VideoDTO

/** Everything a post's reaction bar shows. */
export type ReactionStateDTO = {
  reactionCount: number
  /** Up to 3 reaction types, most used first. */
  topReactions: ReactionType[]
  viewerReaction: ReactionType | null
}

export type PostDTO = ReactionStateDTO & {
  id: string
  /** The post's feedback target: what its reactions and comments attach to. */
  targetId: string
  body: string | null
  createdAt: string
  author: UserSummaryDTO
  media: MediaDTO[]
  /** Comments directly on the post (replies not included). */
  commentCount: number
  /**
   * Up to 3 people who reacted, the viewer first if they did, for
   * "You, Elena + 4".
   */
  reactors: { id: string; name: string }[]
  /** The most popular comment, with its most popular reply, or null. */
  previewComment: CommentPreviewDTO | null
}

export type PostPageDTO = {
  posts: PostDTO[]
  nextCursor: string | null
}

export type CommentDTO = ReactionStateDTO & {
  id: string
  /** The comment's own feedback target: its reactions and replies. */
  targetId: string
  body: string
  createdAt: string
  author: UserSummaryDTO
  replyCount: number
  /** Whether it can be replied to (only comments on posts: two levels). */
  canReply: boolean
}

export type CommentPreviewDTO = CommentDTO & { topReply: CommentDTO | null }

/** How comments and replies are ordered (see CommentSort in @tribal/db). */
export type CommentSortDTO = 'popular' | 'recent'

export type CommentPageDTO = {
  comments: CommentDTO[]
  /** Opaque; pass back as ?cursor= for the next page. */
  nextCursor: string | null
}
