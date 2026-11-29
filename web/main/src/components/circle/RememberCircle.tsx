'use client'

import { useEffect } from 'react'
import { LAST_CIRCLE_COOKIE } from '@/lib/last-circle'

/** Remembers this circle as the one `/` opens next time. Renders nothing. */
export function RememberCircle({ circleId }: { circleId: string }) {
  useEffect(() => {
    document.cookie = `${LAST_CIRCLE_COOKIE}=${circleId}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`
  }, [circleId])
  return null
}
