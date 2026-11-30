import 'server-only'
import {
  findVideo,
  findVideoByProviderId,
  updateVideo,
  type VideoRow,
} from '@tribal/db'
import { MAX_VIDEO_SECONDS } from '@/lib/media-limits'
import {
  deleteVideoAsset,
  fetchVideoState,
  signPlayback,
} from '@/lib/video/mux'
import { getViewer } from './session'
import { isViewerInCircle } from './circles'
import type { VideoDTO, VideoStatusDTO } from './dto'

// Videos: our video_nodes row is the source of truth for a video's status;
// the provider (lib/video/mux.ts) is asked to bring it up to date while the
// video is uploading or processing. That happens when its webhook fires
// (production) and whenever someone asks about an unfinished video (the
// composer and feed check back until it's ready), so local development
// needs no webhook.

const STATUS: Record<VideoRow['status'], VideoStatusDTO> = {
  UPLOADING: 'uploading',
  PROCESSING: 'processing',
  READY: 'ready',
  FAILED: 'failed',
}

/** The video as the browser sees it; signs playback when it's ready. */
export async function toVideoDTO(video: VideoRow): Promise<VideoDTO> {
  const playable = video.status === 'READY' && video.playbackId
  return {
    kind: 'video',
    id: video.mediaId.toString(),
    status: STATUS[video.status],
    error: video.error,
    width: video.width,
    height: video.height,
    durationMs: video.durationMs,
    playback: playable
      ? {
          playbackId: video.playbackId!,
          tokens: await signPlayback(video.playbackId!),
        }
      : null,
  }
}

/**
 * Brings an unfinished video up to date with the provider. Ready and failed
 * videos are final and returned as they are. A video over the length limit
 * is deleted from the provider and marked failed.
 */
export async function syncVideo(video: VideoRow): Promise<VideoRow> {
  if (video.status === 'READY' || video.status === 'FAILED') return video
  let state = await fetchVideoState({
    uploadId: video.providerUploadId,
    assetId: video.providerAssetId,
  })
  if (state.status === 'READY' && state.durationMs > MAX_VIDEO_SECONDS * 1000) {
    await deleteVideoAsset(state.assetId)
    state = {
      status: 'FAILED',
      assetId: state.assetId,
      error: `Videos can be up to ${MAX_VIDEO_SECONDS / 60} minutes long.`,
    }
  }
  if (state.status === video.status && state.status === 'UPLOADING') {
    return video
  }
  return updateVideo(video.mediaId, {
    status: state.status,
    ...(state.status !== 'UPLOADING' && {
      providerAssetId: state.assetId,
    }),
    ...(state.status === 'READY' && {
      playbackId: state.playbackId,
      durationMs: state.durationMs,
      width: state.width,
      height: state.height,
    }),
    ...(state.status === 'FAILED' && { error: state.error }),
  })
}

/**
 * A video for the viewer, up to date: its uploader may always see it, and
 * once it's in a post, so may that circle's members. Null otherwise (or if
 * it doesn't exist), so a video's existence isn't revealed.
 */
export async function getVideoForViewer(
  mediaId: bigint,
): Promise<VideoDTO | null> {
  const viewer = await getViewer()
  if (!viewer) return null
  const video = await findVideo(mediaId)
  if (!video) return null
  const circleId = video.media.post?.post.circleId
  const allowed =
    video.media.uploaderId === viewer.id ||
    (circleId !== undefined && (await isViewerInCircle(circleId)))
  if (!allowed) return null
  return toVideoDTO(await syncVideo(video))
}

/** For the provider's webhook: update whichever video it's about. */
export async function syncVideoByProviderId(ids: {
  uploadId?: string
  assetId?: string
}) {
  const video = await findVideoByProviderId(ids)
  if (video) await syncVideo(video)
}
