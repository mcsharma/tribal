import { Suspense } from 'react'
import {
  NavBarFrame,
  NavBarViewer,
  NavBarViewerSkeleton,
} from '@/components/NavBar'

// The signed-in product: nav bar plus a single centered column.
export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <NavBarFrame>
        {/* Session-dependent → dynamic → must sit behind Suspense under
            cacheComponents. The rest of the nav is in the static shell. */}
        <Suspense fallback={<NavBarViewerSkeleton />}>
          <NavBarViewer />
        </Suspense>
      </NavBarFrame>
      <main className="mx-auto max-w-[680px] px-4 py-6">{children}</main>
    </>
  )
}
