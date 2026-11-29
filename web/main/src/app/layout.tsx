import type { Metadata } from 'next'
import { JetBrains_Mono, Literata, Plus_Jakarta_Sans } from 'next/font/google'
import { SWRProvider } from '@/components/SWRProvider'
import './globals.css'

// next/font self-hosts the font files at build time (no runtime request to
// Google) and exposes them as CSS variables consumed in globals.css.
// Theme fonts (see globals.css): Plus Jakarta Sans for the interface,
// Literata for editorial headings.
const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
})
const literata = Literata({ subsets: ['latin'], variable: '--font-literata' })
const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
})

export const metadata: Metadata = {
  title: { default: 'Tribal', template: '%s · Tribal' },
  description: 'Connect with friends.',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${literata.variable} ${jetbrains.variable}`}
      // globals.css sets smooth scrolling; this tells Next to switch it off
      // during route transitions so navigation jumps straight to the top.
      data-scroll-behavior="smooth"
    >
      <body>
        {/* The nav bar lives in components/AppShell.tsx; the signed-out home
            and /dev are full-page. */}
        <SWRProvider>{children}</SWRProvider>
      </body>
    </html>
  )
}
