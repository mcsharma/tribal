'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

/** What to say when Google sign-in comes back with Better Auth's error code. */
function googleErrorMessage(code: string) {
  switch (code) {
    case 'access_denied':
      return 'Google sign-in was cancelled.'
    case 'account_not_linked':
    case 'unable_to_link_account':
      return 'That email already has an account here. Sign in with your password.'
    default:
      return 'Couldn’t sign in with Google. Try again.'
  }
}

export function SignInForm({
  googleEnabled,
  googleError,
}: {
  googleEnabled: boolean
  googleError: string | null
}) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(
    googleError ? googleErrorMessage(googleError) : null,
  )
  const [isPending, setIsPending] = useState(false)
  const [isGooglePending, setIsGooglePending] = useState(false)

  // Off to Google, and back to / (signed in, so on to your circle). On
  // failure Google's callback lands on /?error=<code>, shown above.
  async function signInWithGoogle() {
    setError(null)
    setIsGooglePending(true)
    const { error } = await authClient.signIn.social({
      provider: 'google',
      callbackURL: '/',
      errorCallbackURL: '/',
    })
    if (error) {
      setIsGooglePending(false)
      setError(error.message ?? 'Couldn’t sign in with Google. Try again.')
    }
  }
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)

  // onSubmit rather than <form action>: React resets the form after an
  // action, which would wipe the email on a wrong password.
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    setError(null)
    setIsPending(true)
    const { error } = await authClient.signIn.email({
      email: String(formData.get('email')),
      password: String(formData.get('password')),
      rememberMe,
    })
    setIsPending(false)
    if (error) {
      setError(error.message ?? 'Something went wrong.')
      return
    }
    // Already on /: re-render it with the session to show the signed-in home.
    router.refresh()
  }

  return (
    <Card
      variant="raised"
      className="relative gap-0 overflow-hidden p-6 md:p-8"
    >
      {/* Warm rim along the top edge. */}
      <div className="from-tonal-border via-primary to-success-foreground absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r" />

      {/* Sign up isn't built yet: the tabs are pinned to "Sign in" (no
          onValueChange), so clicking "Sign up" does nothing. */}
      <Tabs value="sign-in" className="mb-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="sign-in">Sign in</TabsTrigger>
          <TabsTrigger value="sign-up">Sign up</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="mb-6">
        <h2 className="text-headline-sm text-on-surface">Welcome back home</h2>
        <p className="text-body-sm text-on-surface-variant mt-0.5">
          Step inside your circle&apos;s quiet gathering spot.
        </p>
      </div>

      {googleEnabled && (
        <>
          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="w-full"
            disabled={isGooglePending}
            onClick={signInWithGoogle}
          >
            <GoogleIcon />
            {isGooglePending ? 'Opening Google…' : 'Continue with Google'}
          </Button>

          <div className="relative my-6 flex items-center justify-center">
            <div className="bg-outline-variant/40 h-px w-full" />
            <span className="bg-surface-container-lowest dark:bg-surface-container text-on-surface-variant absolute px-3 text-label-sm font-medium">
              or continue with email
            </span>
          </div>
        </>
      )}

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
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

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password" className="text-label-md">
            Password
          </Label>
          <Input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••••••"
            required
            minLength={8}
            autoComplete="current-password"
            trailingIcon={
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="hover:text-on-surface -m-1 flex rounded-md p-1 transition-colors"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </button>
            }
          />
        </div>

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

        {error && (
          <Alert variant="danger">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={isPending}
          className="group shadow-primary/20 mt-2 w-full shadow-md"
        >
          {isPending ? 'Signing in…' : 'Enter your circles'}
          {!isPending && (
            <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
          )}
        </Button>
      </form>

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

      {/* Seeded accounts (web/db/prisma/seed.ts) — development builds only. */}
      {process.env.NODE_ENV === 'development' && (
        <p className="text-body-sm text-on-surface-variant mt-4 text-center">
          Demo: alice@example.com / password123 (also bob, carol, dave, erin)
        </p>
      )}
    </Card>
  )
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        fill="#EA4335"
      />
    </svg>
  )
}
