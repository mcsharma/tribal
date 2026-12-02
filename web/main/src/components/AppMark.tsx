import { cn } from '@/lib/utils'

/**
 * Tribal's mark, from the Stitch designs: a little house, a roof over four
 * bricks, on a terracotta tile. The same drawing as app/icon.svg (the
 * favicon). Size it with `className` (e.g. `size-9`).
 */
export function AppMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden
      className={cn('text-primary shrink-0', className)}
    >
      <rect width="100" height="100" rx="22" fill="currentColor" />
      <g fill="#fff">
        <path d="M49.5 28.8 69.3 44.3H29.7Z" />
        <rect x="29.7" y="49.7" width="11.1" height="10.4" rx="0.8" />
        <rect x="46.8" y="49.7" width="22.5" height="10.4" rx="0.8" />
        <rect x="29.7" y="65.2" width="22.2" height="10.4" rx="0.8" />
        <rect x="56.6" y="65.2" width="12.7" height="10.4" rx="0.8" />
      </g>
    </svg>
  )
}
