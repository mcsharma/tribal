import { NextResponse } from 'next/server'
import { parseSnowflake } from '@tribal/db'
import { getVideoForViewer } from '@/lib/dal/videos'
import type { VideoDTO } from '@/lib/dal/dto'

/**
 * GET /api/videos/[mediaId] — a video's current status (brought up to date
 * with the provider), and once it's ready, what the player needs. The
 * composer and feed check back here until an uploaded video is ready. 404
 * unless the viewer uploaded it or is in the circle it was posted to.
 */
export async function GET(
  _request: Request,
  ctx: RouteContext<'/api/videos/[mediaId]'>,
) {
  const mediaId = parseSnowflake((await ctx.params).mediaId)
  const video = mediaId === null ? null : await getVideoForViewer(mediaId)
  if (!video) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  return NextResponse.json<VideoDTO>(video)
}
