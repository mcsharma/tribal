'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { CircleDTO } from '@/lib/dal/dto'
import { cn } from '@/lib/utils'

const tab =
  'text-label-md text-on-surface-variant hover:text-on-surface flex h-8 items-center gap-1.5 rounded-full px-4 transition-colors'
const activeTab =
  'bg-surface-container-lowest text-brand hover:text-brand shadow-[0_2px_10px_-2px_rgb(92_60_40/0.12)]'

/** "Updates | Members N" for the circle in the URL; nothing elsewhere. */
export function CircleNav({ circles }: { circles: CircleDTO[] }) {
  const pathname = usePathname()
  const circleId = pathname.match(/^\/c\/(\d+)/)?.[1]
  const circle = circles.find((c) => c.id === circleId)
  if (!circle) return <span />

  const onMembers = pathname.endsWith('/members')
  return (
    <nav
      aria-label="Circle"
      className="bg-surface-container-low flex items-center rounded-full p-1"
    >
      <Link
        href={`/c/${circle.id}`}
        aria-current={onMembers ? undefined : 'page'}
        className={cn(tab, !onMembers && activeTab)}
      >
        Updates
      </Link>
      {/* The members screen isn't designed yet, so this tab does nothing
          for now (/c/[id]/members still works by URL). */}
      <button
        type="button"
        aria-current={onMembers ? 'page' : undefined}
        className={cn(tab, onMembers && activeTab)}
      >
        Members
        <span className="bg-success text-success-foreground rounded-full px-1.5 text-label-sm">
          {circle.memberCount}
        </span>
      </button>
    </nav>
  )
}
