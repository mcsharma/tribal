import { Suspense } from 'react'
import {
  NavBarFrame,
  NavBarViewer,
  NavBarViewerSkeleton,
} from '@/components/NavBar'

// The product chrome: nav bar plus a single centered column. Used by
// (app)/layout.tsx and by the signed-in home page.
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <NavBarFrame>
        {/* Session-dependent → dynamic → must sit behind Suspense under
            cacheComponents. The rest of the nav is in the static shell. */}
        <Suspense fallback={<NavBarViewerSkeleton />}>
          <NavBarViewer />
        </Suspense>
      </NavBarFrame>
      <main className="mx-auto max-w-page px-4 pt-4 pb-10">{children}</main>
    </>
  )
}
