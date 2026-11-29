import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Gallery } from './Gallery'

export const metadata: Metadata = { title: 'Components' }

/**
 * /dev/components — every UI component in every state, in light and dark, to
 * compare against the Stitch designs (stitch/ at the repo root). Development
 * only: production builds serve a 404.
 */
export default function ComponentsPage() {
  if (process.env.NODE_ENV !== 'development') notFound()
  return <Gallery />
}
