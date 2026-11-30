import { NextResponse } from 'next/server'
import { syncVideoByProviderId } from '@/lib/dal/videos'
import { readWebhook, webhooksEnabled } from '@/lib/video/mux'

/**
 * POST /api/webhooks/mux — Mux tells us a video's upload or processing
 * moved on. Production only (needs MUX_WEBHOOK_SECRET); without it, the app
 * still learns the same thing by asking Mux when someone checks on the
 * video.
 */
export async function POST(request: Request) {
  if (!webhooksEnabled()) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  let ids: Awaited<ReturnType<typeof readWebhook>>
  try {
    ids = await readWebhook(await request.text(), request.headers)
  } catch {
    return NextResponse.json({ error: 'Bad signature' }, { status: 401 })
  }
  await syncVideoByProviderId(ids)
  // Always 200 for a genuine event, even one about a video we don't know,
  // so Mux doesn't keep retrying it.
  return NextResponse.json({ ok: true })
}
