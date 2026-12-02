import { NextResponse } from 'next/server'
import { acceptInvite } from '@tribal/db'
import { readInviteLink } from '@/lib/dal/invites'
import { getViewer, getViewerEmail } from '@/lib/dal/session'
import { isViewerInCircle } from '@/lib/dal/circles'

/**
 * GET /invite/[token]/accept — where sign-in sends you back to from an
 * invite (Google's callback, for one). Signed in as the invited email:
 * joins the circle and goes there. Anything else goes back to the invite
 * page, which explains (wrong account, expired, …).
 */
export async function GET(
  request: Request,
  ctx: RouteContext<'/invite/[token]/accept'>,
) {
  const { token } = await ctx.params
  const back = NextResponse.redirect(new URL(`/invite/${token}`, request.url))
  const viewer = await getViewer()
  if (!viewer) return back

  const invite = await readInviteLink(token)
  if (invite.status === 'accepted') {
    return (await isViewerInCircle(BigInt(invite.circleId)))
      ? NextResponse.redirect(new URL(`/c/${invite.circleId}`, request.url))
      : back
  }
  if (invite.status !== 'valid' || (await getViewerEmail()) !== invite.email) {
    return back
  }
  const { circleId } = await acceptInvite({
    inviteId: invite.inviteId,
    userId: viewer.id,
  })
  return NextResponse.redirect(new URL(`/c/${circleId}`, request.url))
}
