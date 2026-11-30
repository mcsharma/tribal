import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createVideo } from '@tribal/db'
import { getViewer } from '@/lib/dal/session'
import { getViewerCircles } from '@/lib/dal/circles'
import { toVideoDTO } from '@/lib/dal/videos'
import type { VideoDTO } from '@/lib/dal/dto'
import { MAX_VIDEO_BYTES } from '@/lib/media-limits'
import { createVideoUpload } from '@/lib/video/mux'

const Input = z.object({
  /** The file's size, checked against the limit before any upload starts. */
  size: z.number().int().positive(),
  /** Development only: a free, watermarked 10-second test upload. */
  test: z.boolean().optional(),
})

/**
 * POST /api/videos — start a video upload. Returns the new video (status
 * "uploading") and a one-time URL the browser uploads the file to, straight
 * to the video provider. The composer then attaches the video's ID to the
 * post, like a photo's.
 *
 * The 10-minute limit can only be checked once the provider has the file
 * (see syncVideo); size is checked here, as the browser reports it.
 */
export async function POST(request: Request) {
  const viewer = await getViewer()
  if (!viewer) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
  }
  if ((await getViewerCircles()).length === 0) {
    return NextResponse.json(
      { error: 'Join a circle to share videos.' },
      { status: 403 },
    )
  }
  const input = Input.safeParse(await request.json().catch(() => null))
  if (!input.success) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }
  if (input.data.size > MAX_VIDEO_BYTES) {
    return NextResponse.json(
      { error: 'Videos must be under 1 GB.' },
      { status: 413 },
    )
  }

  const { uploadId, url } = await createVideoUpload({
    origin: new URL(request.url).origin,
    test: Boolean(input.data.test) && process.env.NODE_ENV !== 'production',
  })
  const video = await createVideo({
    uploaderId: viewer.id,
    providerUploadId: uploadId,
  })
  return NextResponse.json<{ video: VideoDTO; uploadUrl: string }>(
    { video: await toVideoDTO(video), uploadUrl: url },
    { status: 201 },
  )
}
