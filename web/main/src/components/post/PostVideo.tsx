'use client'

import useSWR from 'swr'
import MuxPlayer from '@mux/mux-player-react/lazy'
import { CircleAlert, Loader2 } from 'lucide-react'
import type { VideoDTO } from '@/lib/dal/dto'
import { cn } from '@/lib/utils'

const unfinished = (video: VideoDTO) =>
  video.status === 'uploading' || video.status === 'processing'

/**
 * A video in a post. While it's uploading or processing it shows a
 * placeholder and checks back every few seconds (GET /api/videos/[id]);
 * once ready it plays in Mux's player, signed so only circle members can
 * watch, letterboxed on black.
 *
 * It fills its box (`className`), or with `ownShape` sizes itself: the
 * video's own shape once known (16:9 until then), up to 600px tall. Mux's
 * player would otherwise size itself 16:9 regardless.
 */
export function PostVideo({
  video: initial,
  className,
  ownShape = false,
}: {
  video: VideoDTO
  className?: string
  ownShape?: boolean
}) {
  const { data } = useSWR<VideoDTO>(
    unfinished(initial) ? `/api/videos/${initial.id}` : null,
    {
      fallbackData: initial,
      refreshInterval: (latest) => (latest && !unfinished(latest) ? 0 : 4000),
    },
  )
  const video = data ?? initial

  if (ownShape) {
    const shape =
      video.width && video.height
        ? `${video.width} / ${video.height}`
        : '16 / 9'
    return (
      <div
        className={cn('max-h-[600px] w-full', className)}
        style={{ aspectRatio: shape }}
      >
        <VideoBody video={video} className="size-full" />
      </div>
    )
  }
  return <VideoBody video={video} className={className} />
}

function VideoBody({
  video,
  className,
}: {
  video: VideoDTO
  className?: string
}) {
  if (video.status === 'ready' && video.playback) {
    return (
      <MuxPlayer
        playbackId={video.playback.playbackId}
        tokens={video.playback.tokens}
        streamType="on-demand"
        accentColor="#9f3c16"
        className={cn('block bg-black', className)}
        style={{ ['--media-object-fit' as string]: 'contain' }}
      />
    )
  }

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 bg-[#181615] p-6 text-center text-white/85',
        className,
      )}
    >
      {video.status === 'failed' ? (
        <>
          <CircleAlert className="size-6 text-[#fcba5f]" />
          <p className="text-label-md">
            {video.error ?? 'This video couldn’t be processed.'}
          </p>
        </>
      ) : (
        <>
          <Loader2 className="size-6 animate-spin" />
          <p className="text-label-md">
            {video.status === 'uploading'
              ? 'Uploading video…'
              : 'Processing video…'}
          </p>
          <p className="text-label-sm text-white/60 font-normal">
            It’ll play here when it’s ready.
          </p>
        </>
      )}
    </div>
  )
}
