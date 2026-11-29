import { Suspense } from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { getViewer } from '@/lib/dal/session'
import { getViewerCircleList } from '@/lib/dal/circles'
import { CreateCircleForm } from '@/components/circle/CreateCircleForm'
import { Button } from '@/components/ui/button'

/**
 * Home: your circles, and a form to start a new one. Signed-out visitors see
 * what socialhub is and how to sign in.
 */
export default function HomePage() {
  return (
    <Suspense
      fallback={<div className="h-40 animate-pulse rounded-lg bg-muted" />}
    >
      <Home />
    </Suspense>
  )
}

async function Home() {
  const viewer = await getViewer()
  if (!viewer) {
    return (
      <section className="flex flex-col items-start gap-4 rounded-lg border border-border bg-card p-6 shadow-xs">
        <h1 className="text-2xl font-bold">Your close friends, in one place</h1>
        <p className="text-muted-foreground">
          socialhub is for small circles of people you actually know. No public
          posts, no strangers.
        </p>
        <Button render={<Link href="/login" />} nativeButton={false} size="md">
          Log in or sign up
        </Button>
      </section>
    )
  }

  const circles = await getViewerCircleList()
  return (
    <div className="flex flex-col gap-4">
      {circles.length > 0 && (
        <section className="flex flex-col gap-3">
          <h1 className="text-2xl font-bold">Your circles</h1>
          <ul className="flex flex-col gap-2">
            {circles.map((circle) => (
              <li key={circle.id}>
                <Link
                  href={`/c/${circle.id}`}
                  className="flex items-center justify-between rounded-lg border border-border bg-card p-4 shadow-xs hover:bg-accent"
                >
                  <span>
                    <span className="block font-semibold">{circle.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {circle.memberCount === 1
                        ? '1 member'
                        : `${circle.memberCount} members`}
                    </span>
                  </span>
                  <ChevronRight className="size-5 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-5 rounded-lg border border-border bg-card p-6 shadow-xs">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold">
            {circles.length > 0 ? 'Start another circle' : 'Start a circle'}
          </h2>
          <p className="text-muted-foreground">
            A circle is a private group. Only its members can see what’s posted
            in it.
          </p>
        </div>
        <CreateCircleForm />
        <p className="border-t border-border pt-4 text-sm text-muted-foreground">
          Friends can also add you to theirs. Your username is{' '}
          <span className="font-semibold text-foreground">
            @{viewer.username}
          </span>
          .
        </p>
      </section>
    </div>
  )
}
