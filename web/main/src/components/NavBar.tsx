import Link from 'next/link'
import { Flame } from 'lucide-react'
import { getViewer } from '@/lib/dal/session'
import { getViewerCircleList } from '@/lib/dal/circles'
import { Button } from '@/components/ui/button'
import { CircleNav } from '@/components/nav/CircleNav'
import { UserMenu } from '@/components/nav/UserMenu'

// Three columns: logo | circle tabs | user menu. The logo is static (in the
// prerendered shell); the rest depends on the session and streams in.
export function NavBarFrame({ children }: { children: React.ReactNode }) {
  return (
    <header className="bg-surface/90 sticky top-0 z-40 shadow-[0_1px_8px_rgb(92_60_40/0.06)] backdrop-blur-xl">
      <div className="mx-auto grid h-16 max-w-page grid-cols-[1fr_auto_1fr] items-center gap-3 px-4">
        <Link
          href="/"
          className="flex items-center gap-2 justify-self-start rounded-xl"
        >
          <span className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-xl shadow-sm">
            <Flame className="size-5" fill="currentColor" />
          </span>
          <span className="font-heading text-headline-sm text-brand hidden sm:inline">
            Tribal
          </span>
        </Link>
        {children}
      </div>
    </header>
  )
}

// Dynamic part: depends on the session cookie, so it streams in behind
// <Suspense> (see components/AppShell.tsx).
export async function NavBarViewer() {
  const viewer = await getViewer()
  if (!viewer) {
    return (
      <Button
        className="col-start-3 justify-self-end"
        render={<Link href="/" />}
        nativeButton={false}
      >
        Sign in
      </Button>
    )
  }
  const circles = await getViewerCircleList()
  return (
    <>
      <CircleNav circles={circles} />
      <UserMenu
        viewer={viewer}
        circles={circles}
        className="col-start-3 justify-self-end"
      />
    </>
  )
}

export function NavBarViewerSkeleton() {
  return (
    <div className="bg-muted col-start-3 h-9 w-28 animate-pulse justify-self-end rounded-full" />
  )
}
