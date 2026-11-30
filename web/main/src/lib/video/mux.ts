import 'server-only'
import Mux from '@mux/mux-node'

// The video provider: Mux. Everything that talks to it is in this file, so
// it can be swapped (for another provider, or our own transcoder) without
// touching the rest of the app; callers see only the types below.
//
// Videos are uploaded by the browser straight to Mux (never through our
// server), transcoded there, and streamed from Mux's CDN. Playback is
// signed: a playback ID alone won't play, so only people we give a token
// to (circle members) can watch. Keys: MUX_* in web/.env (see .env.example).

/** How long a playback token lasts: long enough to finish watching. */
const PLAYBACK_TOKEN_TTL = '12h'

let client: Mux | undefined

// Created lazily so `next build` doesn't need the keys.
function mux(): Mux {
  client ??= new Mux({
    tokenId: requireEnv('MUX_TOKEN_ID'),
    tokenSecret: requireEnv('MUX_TOKEN_SECRET'),
    jwtSigningKey: requireEnv('MUX_SIGNING_KEY_ID'),
    jwtPrivateKey: requireEnv('MUX_SIGNING_PRIVATE_KEY'),
    webhookSecret: process.env.MUX_WEBHOOK_SECRET || null,
  })
  return client
}

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is not set (see web/.env.example).`)
  return value
}

/**
 * Starts a direct upload: the URL the browser sends the file to, and the
 * upload's ID (how we find the video again). `test` uploads are free,
 * watermarked, cut to 10 seconds and deleted after a day; the browser tests
 * use them.
 */
export async function createVideoUpload({
  origin,
  test,
}: {
  /** The page's origin, which Mux must allow to upload. */
  origin: string
  test: boolean
}) {
  const upload = await mux().video.uploads.create({
    cors_origin: origin,
    test,
    // A day: plenty for a slow 1 GB upload, which resumes after drops.
    timeout: 24 * 60 * 60,
    new_asset_settings: {
      playback_policies: ['signed'],
      // Basic quality: free encoding, and fine for phone video.
      video_quality: 'basic',
      max_resolution_tier: '1080p',
    },
  })
  if (!upload.url) throw new Error('Mux returned an upload without a URL.')
  return { uploadId: upload.id, url: upload.url }
}

/** Where a video is at, as far as the provider knows. */
export type ProviderVideoState =
  | { status: 'UPLOADING' }
  | { status: 'PROCESSING'; assetId: string }
  | {
      status: 'READY'
      assetId: string
      playbackId: string
      durationMs: number
      width: number | null
      height: number | null
    }
  | { status: 'FAILED'; assetId: string | null; error: string }

/**
 * Asks Mux where a video is: still uploading, processing, ready (with what
 * the player needs) or failed. Pass the asset ID once known, to skip
 * looking it up from the upload.
 */
export async function fetchVideoState({
  uploadId,
  assetId,
}: {
  uploadId: string
  assetId: string | null
}): Promise<ProviderVideoState> {
  if (!assetId) {
    const upload = await mux().video.uploads.retrieve(uploadId)
    if (
      upload.status === 'errored' ||
      upload.status === 'cancelled' ||
      upload.status === 'timed_out'
    ) {
      return {
        status: 'FAILED',
        assetId: null,
        error: 'The upload didn’t finish. Try again.',
      }
    }
    if (!upload.asset_id) return { status: 'UPLOADING' }
    assetId = upload.asset_id
  }

  const asset = await mux().video.assets.retrieve(assetId)
  if (asset.status === 'errored') {
    return {
      status: 'FAILED',
      assetId,
      error:
        asset.errors?.type === 'invalid_input'
          ? 'That file isn’t a video we can play.'
          : 'This video couldn’t be processed.',
    }
  }
  const playbackId = asset.playback_ids?.find((p) => p.policy === 'signed')?.id
  if (asset.status !== 'ready' || !playbackId) {
    return { status: 'PROCESSING', assetId }
  }
  const track = asset.tracks?.find((t) => t.type === 'video')
  return {
    status: 'READY',
    assetId,
    playbackId,
    durationMs: Math.round((asset.duration ?? 0) * 1000),
    width: track?.max_width ?? null,
    height: track?.max_height ?? null,
  }
}

/** Deletes a video from Mux (e.g. one over the length limit). */
export async function deleteVideoAsset(assetId: string) {
  await mux().video.assets.delete(assetId)
}

/**
 * Signed tokens for playing a video, plus its poster and the storyboard
 * shown while scrubbing. Give these only to people allowed to watch.
 */
export async function signPlayback(playbackId: string) {
  const tokens = await mux().jwt.signPlaybackId(playbackId, {
    type: ['video', 'thumbnail', 'storyboard'],
    expiration: PLAYBACK_TOKEN_TTL,
  })
  return {
    playback: tokens['playback-token'] ?? '',
    thumbnail: tokens['thumbnail-token'] ?? '',
    storyboard: tokens['storyboard-token'] ?? '',
  }
}

/** Whether webhooks are set up (MUX_WEBHOOK_SECRET; production only). */
export const webhooksEnabled = () => Boolean(process.env.MUX_WEBHOOK_SECRET)

/**
 * Checks a webhook's signature and returns the IDs it's about, or throws.
 * Every event is handled the same way: find the video and re-read its
 * state, so only the IDs matter.
 */
export async function readWebhook(body: string, headers: Headers) {
  const event = await mux().webhooks.unwrap(body, headers)
  const data = event.data as { id?: string; upload_id?: string }
  return event.type.startsWith('video.upload.')
    ? { uploadId: data.id }
    : event.type.startsWith('video.asset.')
      ? { assetId: data.id, uploadId: data.upload_id }
      : {}
}
