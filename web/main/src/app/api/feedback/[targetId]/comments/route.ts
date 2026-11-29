import { NextResponse } from 'next/server'
import { parseSnowflake } from '@tribal/db'
import { getViewer } from '@/lib/dal/session'
import { getComments } from '@/lib/dal/feedback'
import type { CommentPageDTO } from '@/lib/dal/dto'

/**
 * GET /api/feedback/[targetId]/comments?sort=popular|recent&cursor= — one
 * page of the comments left on any feedback target (a post's comments, or a
 * comment's replies). Loaded when a discussion or comment is expanded; 404
 * unless the viewer is in the target's circle.
 */
export async function GET(
  request: Request,
  ctx: RouteContext<'/api/feedback/[targetId]/comments'>,
) {
  if (!(await getViewer())) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
  }
  const targetId = parseSnowflake((await ctx.params).targetId)
  if (targetId === null) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 })
  }
  const params = new URL(request.url).searchParams
  const sort = params.get('sort') === 'recent' ? 'recent' : 'popular'
  const page = await getComments(targetId, sort, params.get('cursor'))
  if (!page) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  return NextResponse.json<CommentPageDTO>(page)
}
