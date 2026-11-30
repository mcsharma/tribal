'use client'

import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Images } from 'lucide-react'
import type { MediaDTO } from '@/lib/dal/dto'
import { cn } from '@/lib/utils'
import { PostVideo } from './PostVideo'

/**
 * A post's photos and videos, edge to edge in the card. One item shows at
 * its own aspect ratio (up to 600px tall); several become a swipeable
 * carousel (scroll-snap, so touch and trackpads work natively) with arrows,
 * a "1 / 4" counter and dots. Each photo opens its full-size version;
 * videos play in place.
 *
 * Plain <img> rather than next/image: photos are already resized at upload,
 * and their signed URLs come from private storage.
 */
export function PostMedia({ media }: { media: MediaDTO[] }) {
  const track = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  if (media.length === 0) return null

  if (media.length === 1) {
    const item = media[0]!
    if (item.kind === 'video') {
      return <PostVideo video={item} ownShape />
    }
    const photo = item
    return (
      <a
        href={photo.fullUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="bg-surface-container block"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.url}
          alt=""
          width={photo.width}
          height={photo.height}
          loading="lazy"
          className="max-h-[600px] w-full object-cover"
        />
      </a>
    )
  }

  const go = (to: number) => {
    const el = track.current
    if (!el) return
    el.scrollTo({ left: to * el.clientWidth, behavior: 'smooth' })
  }

  return (
    <div className="group relative bg-[#181615]">
      <div
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget
          setIndex(Math.round(el.scrollLeft / el.clientWidth))
        }}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="Photos and videos"
      >
        {media.map((item, i) =>
          item.kind === 'video' ? (
            <div
              key={item.id}
              className="relative aspect-[4/3] w-full shrink-0 snap-center"
              aria-label={`Video ${i + 1} of ${media.length}`}
            >
              <PostVideo video={item} className="size-full" />
            </div>
          ) : (
            <a
              key={item.id}
              href={item.fullUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="relative aspect-[4/3] w-full shrink-0 snap-center"
              aria-label={`Photo ${i + 1} of ${media.length}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.url}
                alt=""
                loading={i === 0 ? 'eager' : 'lazy'}
                className="size-full object-cover"
              />
            </a>
          ),
        )}
      </div>

      <span className={cn(overlayPill, 'absolute top-3 right-3')}>
        <Images className="size-3.5 text-[#fcba5f]" />
        {index + 1} / {media.length}
      </span>
      {index > 0 && (
        <button
          type="button"
          aria-label="Previous"
          onClick={() => go(index - 1)}
          className={cn(arrow, 'left-3')}
        >
          <ArrowLeft />
        </button>
      )}
      {index < media.length - 1 && (
        <button
          type="button"
          aria-label="Next"
          onClick={() => go(index + 1)}
          className={cn(arrow, 'right-3')}
        >
          <ArrowRight />
        </button>
      )}
      <div className="pointer-events-none absolute right-0 bottom-3 left-0 flex justify-center gap-1.5">
        {media.map((item, i) => (
          <span
            key={item.id}
            className={cn(
              'size-1.5 rounded-full bg-white/50 transition-all',
              i === index && 'w-4 bg-white',
            )}
          />
        ))}
      </div>
    </div>
  )
}

const overlayPill =
  'flex items-center gap-1.5 rounded-full border border-white/10 bg-black/60 px-2.5 py-0.5 text-label-sm text-white/90 backdrop-blur-sm'
const arrow =
  'absolute top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-black/60 text-white shadow-md backdrop-blur-sm transition-colors hover:bg-black/80 [&_svg]:size-4'
