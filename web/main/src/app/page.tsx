import { Suspense } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { isGoogleEnabled } from '@/lib/auth'
import { getViewer } from '@/lib/dal/session'
import { getViewerCircleList } from '@/lib/dal/circles'
import { LAST_CIRCLE_COOKIE } from '@/lib/last-circle'
import { AppShell } from '@/components/AppShell'
import { SignInScreen } from '@/components/auth/SignInScreen'
import { CreateCircleForm } from '@/components/circle/CreateCircleForm'

/**
 * Home.
 *  - Signed out: the full-page sign-in screen (there's no login route).
 *  - Signed in: straight to the circle you last opened (or your newest),
 *    or, with no circles yet, a prompt to start one.
 * Lives outside the (app) group so the signed-out view has no nav bar.
 */
export default function HomePage({ searchParams }: PageProps<'/'>) {
  // The session decides the whole page, so nothing can be prerendered
  // around it; the lookup is quick, so no visible fallback.
  return (
    <Suspense>
      <Home searchParams={searchParams} />
    </Suspense>
  )
}

async function Home({
  searchParams,
}: {
  searchParams: PageProps<'/'>['searchParams']
}) {
  const viewer = await getViewer()
  if (!viewer) {
    // Failed Google sign-ins and bad verification links come back here as
    // ?error=<code>.
    const { error } = await searchParams
    return (
      <SignInScreen
        googleEnabled={isGoogleEnabled}
        authError={typeof error === 'string' ? error : null}
      />
    )
  }

  const circles = await getViewerCircleList()
  if (circles.length > 0) {
    const last = (await cookies()).get(LAST_CIRCLE_COOKIE)?.value
    const circle = circles.find((c) => c.id === last) ?? circles.at(-1)!
    redirect(`/c/${circle.id}`)
  }

  return (
    <AppShell>
      <section className="bg-surface-container-lowest dark:bg-surface-container-low border-outline-variant/30 mx-auto mt-6 flex max-w-xl flex-col gap-5 rounded-2xl border p-6 shadow-sm md:p-8">
        <div className="flex flex-col gap-1">
          <h1 className="text-headline-md">Start your first circle</h1>
          <p className="text-on-surface-variant">
            A circle is a private group. Only its members can see what’s posted
            in it. Friends can also add you to theirs — your username is{' '}
            <span className="text-on-surface font-semibold">
              @{viewer.username}
            </span>
            .
          </p>
        </div>
        <CreateCircleForm />
      </section>
    </AppShell>
  )
}
