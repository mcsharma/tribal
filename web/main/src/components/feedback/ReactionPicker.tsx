'use client'

import { useEffect, useRef, useState } from 'react'
import { Heart } from 'lucide-react'
import { REACTIONS, REACTION_TYPES, type ReactionType } from '@/lib/reactions'
import { cn } from '@/lib/utils'

/**
 * A row of reactions. The viewer's current one is marked (tinted, ringed,
 * with a dot under it); picking it again removes it.
 */
export function ReactionPicker({
  current,
  onPick,
  types = REACTION_TYPES,
  autoFocus = false,
  className,
}: {
  current: ReactionType | null
  onPick: (type: ReactionType | null) => void
  types?: readonly ReactionType[]
  /** Focus the first reaction (when opened from the keyboard). */
  autoFocus?: boolean
  className?: string
}) {
  return (
    <div
      role="group"
      aria-label="Reactions"
      className={cn(
        'bg-popover z-20 flex w-fit items-center gap-0.5 rounded-full p-1 shadow-lg',
        className,
      )}
    >
      {types.map((type, i) => (
        <button
          key={type}
          type="button"
          title={REACTIONS[type].label}
          aria-label={REACTIONS[type].label}
          aria-pressed={current === type}
          autoFocus={autoFocus && i === 0}
          onClick={() => onPick(current === type ? null : type)}
          className={cn(
            'focus-visible:ring-ring/30 relative rounded-full p-1.5 text-xl leading-none transition-transform outline-none hover:scale-125 focus-visible:ring-[3px]',
            current === type &&
              'bg-primary/15 ring-primary/40 ring-1 after:absolute after:-bottom-1 after:left-1/2 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-primary',
          )}
        >
          {REACTIONS[type].emoji}
        </button>
      ))}
    </div>
  )
}

const HOVER_OPEN_MS = 500
const HOVER_CLOSE_MS = 300
const LONG_PRESS_MS = 450

/**
 * The one-tap reaction: a heart that toggles Love, or removes whatever the
 * viewer reacted with (shown as that reaction's emoji). With the count,
 * unless `showCount` is off.
 *
 * Resting the pointer on it opens all the reactions above it, the current
 * one marked; they stay open while the pointer is on them. Touch screens
 * have no hover, so there it's a long press; from the keyboard, the Up
 * arrow.
 */
export function ReactToggle({
  current,
  count,
  onReact,
  size = 'md',
  showCount = true,
}: {
  current: ReactionType | null
  count: number
  onReact: (type: ReactionType | null) => void
  size?: 'sm' | 'md'
  /** Off where the count is shown elsewhere (a comment's bubble badge). */
  showCount?: boolean
}) {
  const [picker, setPicker] = useState<'pointer' | 'keyboard' | null>(null)
  const rootRef = useRef<HTMLSpanElement>(null)
  const openTimer = useRef<number | undefined>(undefined)
  const closeTimer = useRef<number | undefined>(undefined)
  const pressTimer = useRef<number | undefined>(undefined)
  // Set when a touch became a long press, so the tap that ends it doesn't
  // also toggle Love.
  const longPressed = useRef(false)
  const lastPointer = useRef('mouse')
  const clearTimers = () =>
    [openTimer, closeTimer, pressTimer].forEach((t) =>
      window.clearTimeout(t.current),
    )

  useEffect(() => clearTimers, [])
  useEffect(() => {
    if (!picker) return
    const close = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setPicker(null)
    }
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setPicker(null)
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [picker])

  const pick = (type: ReactionType | null) => {
    clearTimers()
    setPicker(null)
    onReact(type)
  }

  return (
    // Hover is tracked on the wrapper, which also holds the picker, so
    // moving from the heart up to the reactions keeps them open.
    <span
      ref={rootRef}
      className="relative inline-flex"
      onPointerEnter={(e) => {
        if (e.pointerType === 'touch') return
        window.clearTimeout(closeTimer.current)
        if (picker) return
        openTimer.current = window.setTimeout(
          () => setPicker('pointer'),
          HOVER_OPEN_MS,
        )
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'touch') return
        window.clearTimeout(openTimer.current)
        if (picker !== 'pointer') return
        closeTimer.current = window.setTimeout(
          () => setPicker(null),
          HOVER_CLOSE_MS,
        )
      }}
    >
      <button
        type="button"
        aria-pressed={current !== null}
        aria-label={
          current
            ? `Remove your reaction (${REACTIONS[current].label})`
            : 'Love'
        }
        aria-haspopup="true"
        aria-expanded={picker !== null}
        onPointerDown={(e) => {
          lastPointer.current = e.pointerType
          longPressed.current = false
          // A click means Love; don't pop the reactions up after it.
          window.clearTimeout(openTimer.current)
          if (e.pointerType !== 'touch' || e.button !== 0) return
          pressTimer.current = window.setTimeout(() => {
            longPressed.current = true
            setPicker('pointer')
          }, LONG_PRESS_MS)
        }}
        onPointerUp={() => window.clearTimeout(pressTimer.current)}
        onPointerCancel={() => window.clearTimeout(pressTimer.current)}
        onContextMenu={(e) => {
          // What a long press fires on Android: no native menu there.
          if (lastPointer.current !== 'touch') return
          e.preventDefault()
          window.clearTimeout(pressTimer.current)
          longPressed.current = true
          setPicker('pointer')
        }}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowUp') return
          e.preventDefault()
          setPicker('keyboard')
        }}
        onClick={() => {
          if (longPressed.current) {
            longPressed.current = false
            return
          }
          pick(current ? null : 'LOVE')
        }}
        className={cn(
          'text-on-surface-variant hover:bg-surface-container focus-visible:ring-ring/30 inline-flex touch-manipulation items-center gap-1 rounded-full transition-[color,background-color,scale] outline-none select-none focus-visible:ring-[3px] active:scale-95 [-webkit-touch-callout:none]',
          size === 'md' ? 'text-label-md h-8 px-2' : 'text-label-sm h-6 px-1.5',
          current && 'text-brand',
        )}
      >
        {current && current !== 'LOVE' ? (
          <span
            aria-hidden
            className={size === 'md' ? 'text-lg leading-none' : 'leading-none'}
          >
            {REACTIONS[current].emoji}
          </span>
        ) : (
          <Heart
            className={cn(
              size === 'md' ? 'size-5' : 'size-3.5',
              current && 'fill-current',
            )}
          />
        )}
        {showCount && count > 0 && <span>{count}</span>}
      </button>
      {picker && (
        // Padding, not margin, below the picker: the gap stays "on" it.
        <div className="absolute bottom-full left-0 z-20 pb-1.5">
          <ReactionPicker
            current={current}
            autoFocus={picker === 'keyboard'}
            onPick={pick}
          />
        </div>
      )}
    </span>
  )
}
