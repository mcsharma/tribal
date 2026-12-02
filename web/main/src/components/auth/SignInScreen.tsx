import { EyeOff, Flame, HandHeart, Hourglass } from 'lucide-react'
import { SignInForm } from './SignInForm'

// Stitch "sign_in_sign_up" screen: the signed-out home page (app/page.tsx).
// The form is a Client Component that talks to Better Auth from the browser.
export function SignInScreen({
  googleEnabled,
  googleError,
}: {
  /** Whether Google sign-in is configured (GOOGLE_CLIENT_* in web/.env). */
  googleEnabled: boolean
  /** The error code Google sign-in came back with, if it failed. */
  googleError: string | null
}) {
  return (
    <main className="relative flex min-h-dvh flex-col items-center overflow-hidden px-4 pt-10 pb-16 sm:pt-14">
      {/* Ambient warm glow behind the brand. */}
      <div className="bg-tonal/40 pointer-events-none absolute -top-12 -z-10 size-96 rounded-full blur-3xl" />
      <div className="bg-success/40 pointer-events-none absolute top-8 right-1/4 -z-10 size-64 rounded-full blur-2xl" />

      <header className="flex flex-col items-center pb-8 text-center">
        <span className="bg-surface-container-high/80 text-success-foreground mb-4 inline-flex items-center gap-2.5 rounded-full px-3 py-1.5 text-label-sm uppercase shadow-sm backdrop-blur-sm">
          <span className="bg-success-foreground size-2 animate-pulse rounded-full" />
          Private sanctuary
        </span>
        <div className="flex items-center gap-3">
          <span className="bg-primary text-primary-foreground shadow-primary/20 flex size-10 items-center justify-center rounded-xl shadow-md">
            <Flame className="size-6" fill="currentColor" />
          </span>
          <h1 className="text-headline-lg sm:text-display-lg text-on-surface">
            Tribal
          </h1>
        </div>
        <p className="text-on-surface-variant text-body-lg mt-3 max-w-md">
          A private home for your closest people. No algorithms, no public
          feeds, no vanity metrics.
        </p>
      </header>

      <div className="grid w-full max-w-4xl items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SignInForm googleEnabled={googleEnabled} googleError={googleError} />
        </div>
        <ul className="bg-surface-container-low space-y-4 rounded-xl p-5 shadow-sm lg:col-span-5 lg:mt-2">
          <Principle
            icon={<EyeOff />}
            tone="bg-success text-success-foreground"
            title="Zero surveillance feeds"
          >
            Your photos and posts stay within the circles you choose.
          </Principle>
          <Principle
            icon={<HandHeart />}
            tone="bg-warning text-warning-foreground"
            title="No follower counts"
          >
            Reactions are quiet and kind, never a scoreboard.
          </Principle>
          <Principle
            icon={<Hourglass />}
            tone="bg-tonal text-tonal-foreground"
            title="Designed for slow care"
          >
            Log off whenever you like — your circle will still be here.
          </Principle>
        </ul>
      </div>
    </main>
  )
}

function Principle({
  icon,
  tone,
  title,
  children,
}: {
  icon: React.ReactNode
  tone: string
  title: string
  children: React.ReactNode
}) {
  return (
    <li className="flex items-start gap-3">
      <span
        className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full [&_svg]:size-3.5 ${tone}`}
      >
        {icon}
      </span>
      <div>
        <p className="text-label-md text-on-surface">{title}</p>
        <p className="text-body-sm text-on-surface-variant">{children}</p>
      </div>
    </li>
  )
}
