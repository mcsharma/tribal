'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MailCheck,
  User,
} from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { resendSignUpEmailAction } from '@/lib/actions/sign-up'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { GoogleIcon } from './GoogleIcon'

// The signed-out home: Sign in and Sign up tabs, and "Check your inbox",
// where email sign-ups wait until they verify (sign-up leads there, and so
// does signing in unverified, which also sends a fresh link). Nothing else
// is reachable until then: Better Auth gives unverified accounts no session.

type View =
  | { mode: 'sign-in' }
  | { mode: 'sign-up' }
  | { mode: 'check-inbox'; email: string; resent: boolean }

/** Errors that come back to / as ?error=<code>, from Google or a link. */
function authErrorMessage(code: string) {
  switch (code.toLowerCase()) {
    case 'access_denied':
      return 'Google sign-in was cancelled.'
    case 'account_not_linked':
    case 'unable_to_link_account':
      return 'That email already has an account here. Sign in with your password.'
    case 'token_expired':
      return 'That verification link has expired. Sign in to get a new one.'
    case 'invalid_token':
      return 'That verification link isn’t valid. Sign in to get a new one.'
    default:
      return 'Something went wrong signing in. Try again.'
  }
}

export function SignInForm({
  googleEnabled,
  authError,
}: {
  googleEnabled: boolean
  authError: string | null
}) {
  const [view, setView] = useState<View>({ mode: 'sign-in' })
  const [error, setError] = useState<string | null>(
    authError ? authErrorMessage(authError) : null,
  )
  const switchTo = (mode: 'sign-in' | 'sign-up') => {
    setError(null)
    setView({ mode })
  }
  const checkInbox = (email: string, resent: boolean) =>
    setView({ mode: 'check-inbox', email, resent })

  return (
    <Card
      variant="raised"
      className="relative gap-0 overflow-hidden p-6 md:p-8"
    >
      {/* Warm rim along the top edge. */}
      <div className="from-tonal-border via-primary to-success-foreground absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r" />

      {view.mode === 'check-inbox' ? (
        <CheckInbox
          email={view.email}
          resent={view.resent}
          onBack={() => switchTo('sign-in')}
        />
      ) : (
        <>
          <Tabs
            value={view.mode}
            onValueChange={(mode) => switchTo(mode as 'sign-in' | 'sign-up')}
            className="mb-6"
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="sign-in">Sign in</TabsTrigger>
              <TabsTrigger value="sign-up">Sign up</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="mb-6">
            <h2 className="text-headline-sm text-on-surface">
              {view.mode === 'sign-in'
                ? 'Welcome back home'
                : 'Make a home for your people'}
            </h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">
              {view.mode === 'sign-in'
                ? 'Step inside your circle’s quiet gathering spot.'
                : 'Create your account, then start a circle or join one you’re added to.'}
            </p>
          </div>

          {googleEnabled && (
            <>
              <GoogleButton onError={setError} />
              <div className="relative my-6 flex items-center justify-center">
                <div className="bg-outline-variant/40 h-px w-full" />
                <span className="bg-surface-container-lowest dark:bg-surface-container text-on-surface-variant absolute px-3 text-label-sm font-medium">
                  or continue with email
                </span>
              </div>
            </>
          )}

          {view.mode === 'sign-in' ? (
            <SignInFields
              error={error}
              setError={setError}
              onUnverified={(email) => checkInbox(email, true)}
            />
          ) : (
            <SignUpFields
              error={error}
              setError={setError}
              onSignedUp={(email) => checkInbox(email, false)}
            />
          )}

          <Alert className="bg-surface-container-high/60 mt-6">
            <Lock className="text-success-foreground" />
            <AlertDescription>
              <p>
                <strong className="text-on-surface font-semibold">
                  Purely private:
                </strong>{' '}
                every circle needs an invite from someone you already know. No
                public discovery.
              </p>
            </AlertDescription>
          </Alert>

          {/* Seeded accounts (web/db/prisma/seed.ts) — development only. */}
          {process.env.NODE_ENV === 'development' &&
            view.mode === 'sign-in' && (
              <p className="text-body-sm text-on-surface-variant mt-4 text-center">
                Demo: alice@example.com / password123 (also bob, carol, dave,
                erin)
              </p>
            )}
        </>
      )}
    </Card>
  )
}

/** Off to Google, and back to / (signed in); errors come back as ?error=. */
function GoogleButton({ onError }: { onError: (error: string) => void }) {
  const [isPending, setIsPending] = useState(false)
  return (
    <Button
      type="button"
      variant="secondary"
      size="lg"
      className="w-full"
      disabled={isPending}
      onClick={async () => {
        setIsPending(true)
        const { error } = await authClient.signIn.social({
          provider: 'google',
          callbackURL: '/',
          errorCallbackURL: '/',
        })
        if (error) {
          setIsPending(false)
          onError(error.message ?? 'Couldn’t sign in with Google. Try again.')
        }
      }}
    >
      <GoogleIcon />
      {isPending ? 'Opening Google…' : 'Continue with Google'}
    </Button>
  )
}

function SignInFields({
  error,
  setError,
  onUnverified,
}: {
  error: string | null
  setError: (error: string | null) => void
  /** Not verified yet: Better Auth has just sent a fresh link. */
  onUnverified: (email: string) => void
}) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)

  // onSubmit rather than <form action>: React resets the form after an
  // action, which would wipe the email on a wrong password.
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email'))
    setError(null)
    setIsPending(true)
    const { error } = await authClient.signIn.email({
      email,
      password: String(formData.get('password')),
      rememberMe,
      // Where the verification link lands, if one is sent.
      callbackURL: '/',
    })
    setIsPending(false)
    if (error?.code === 'EMAIL_NOT_VERIFIED') return onUnverified(email)
    if (error) return setError(error.message ?? 'Something went wrong.')
    // Already on /: re-render it with the session to show the signed-in home.
    router.refresh()
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <EmailField />
      <PasswordField autoComplete="current-password" />

      <div className="flex items-center justify-between pt-1">
        <Label className="text-body-sm text-on-surface-variant font-normal">
          <Checkbox
            checked={rememberMe}
            onCheckedChange={(checked) => setRememberMe(checked)}
          />
          Remember this device
        </Label>
        {/* No reset flow yet. */}
        <button
          type="button"
          className="text-brand text-label-sm underline-offset-4 hover:underline"
        >
          Forgot password?
        </button>
      </div>

      <FormError error={error} />
      <SubmitButton pending={isPending} pendingLabel="Signing in…">
        Enter your circles
      </SubmitButton>
    </form>
  )
}

function SignUpFields({
  error,
  setError,
  onSignedUp,
}: {
  error: string | null
  setError: (error: string | null) => void
  onSignedUp: (email: string) => void
}) {
  const [isPending, setIsPending] = useState(false)

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email'))
    setError(null)
    setIsPending(true)
    // Sends the verification email; its link signs in and comes back to /.
    // An email that already has an account looks the same here (so emails
    // can't be probed), but gets no email.
    const { error } = await authClient.signUp.email({
      name: String(formData.get('name')).trim(),
      email,
      password: String(formData.get('password')),
      callbackURL: '/',
    })
    setIsPending(false)
    if (error) return setError(error.message ?? 'Something went wrong.')
    onSignedUp(email)
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="name" className="text-label-md">
          Your name
        </Label>
        <Input
          id="name"
          name="name"
          placeholder="How your circles will see you"
          required
          maxLength={60}
          autoComplete="name"
          trailingIcon={<User />}
        />
      </div>
      <EmailField />
      <PasswordField
        autoComplete="new-password"
        hint="At least 8 characters."
      />
      <FormError error={error} />
      <SubmitButton pending={isPending} pendingLabel="Creating your account…">
        Create account
      </SubmitButton>
    </form>
  )
}

/**
 * Waiting for the email to be verified. The link in the email verifies it,
 * signs in and lands on /. Resending sends another (each link lasts 24h).
 */
function CheckInbox({
  email,
  resent,
  onBack,
}: {
  email: string
  /** Arrived here by signing in unverified: a fresh link was just sent. */
  resent: boolean
  onBack: () => void
}) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>(
    'idle',
  )
  async function resend() {
    setStatus('sending')
    try {
      await resendSignUpEmailAction(email)
      setStatus('sent')
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="flex flex-col items-center gap-3 py-4 text-center">
      <span className="bg-primary/10 text-brand flex size-14 items-center justify-center rounded-2xl">
        <MailCheck className="size-7" />
      </span>
      <h2 className="text-headline-sm text-on-surface mt-2">
        Check your inbox
      </h2>
      <p className="text-body-md text-on-surface-variant max-w-sm">
        {resent
          ? 'Your email isn’t verified yet. We’ve sent a fresh link to '
          : 'We sent a link to '}
        <strong className="text-on-surface font-semibold">{email}</strong>.
        Click it to verify your email, and you’re in.
      </p>
      {process.env.NODE_ENV === 'development' && (
        <p className="text-body-sm text-on-surface-variant">
          Development: emails land in Mailpit,{' '}
          <a
            href="http://localhost:8025"
            target="_blank"
            rel="noreferrer"
            className="text-brand underline-offset-4 hover:underline"
          >
            localhost:8025
          </a>
          .
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={status === 'sending' || status === 'sent'}
          onClick={resend}
        >
          {status === 'sending'
            ? 'Sending…'
            : status === 'sent'
              ? 'Sent again'
              : 'Resend email'}
        </Button>
        <Button type="button" variant="ghost" onClick={onBack}>
          <ArrowLeft />
          Back to sign in
        </Button>
      </div>
      {status === 'error' && (
        <p className="text-danger-foreground text-body-sm">
          Couldn’t send it. Try again in a minute.
        </p>
      )}
    </div>
  )
}

function EmailField() {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="email" className="text-label-md">
        Email address
      </Label>
      <Input
        id="email"
        name="email"
        type="email"
        placeholder="you@domain.com"
        required
        autoComplete="email"
        trailingIcon={<Mail />}
      />
    </div>
  )
}

function PasswordField({
  autoComplete,
  hint,
}: {
  autoComplete: 'current-password' | 'new-password'
  hint?: string
}) {
  const [show, setShow] = useState(false)
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="password" className="text-label-md">
        Password
      </Label>
      <Input
        id="password"
        name="password"
        type={show ? 'text' : 'password'}
        placeholder="••••••••••••"
        required
        minLength={8}
        autoComplete={autoComplete}
        trailingIcon={
          <button
            type="button"
            aria-label={show ? 'Hide password' : 'Show password'}
            className="hover:text-on-surface -m-1 flex rounded-md p-1 transition-colors"
            onClick={() => setShow(!show)}
          >
            {show ? <EyeOff /> : <Eye />}
          </button>
        }
      />
      {hint && <p className="text-body-sm text-on-surface-variant">{hint}</p>}
    </div>
  )
}

function FormError({ error }: { error: string | null }) {
  if (!error) return null
  return (
    <Alert variant="danger">
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  )
}

function SubmitButton({
  pending,
  pendingLabel,
  children,
}: {
  pending: boolean
  pendingLabel: string
  children: React.ReactNode
}) {
  return (
    <Button
      type="submit"
      size="lg"
      disabled={pending}
      className="group shadow-primary/20 mt-2 w-full shadow-md"
    >
      {pending ? pendingLabel : children}
      {!pending && (
        <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
      )}
    </Button>
  )
}
