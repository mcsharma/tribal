'use client'

import { useActionState, useState } from 'react'
import { ArrowRight, Eye, EyeOff, Mail, User } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { joinWithPasswordAction, type JoinState } from '@/lib/actions/invites'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { GoogleIcon } from './GoogleIcon'

/**
 * The invite page, signed out: join with Google, a new password, or an
 * existing account's password, always as the invited email. Password
 * joins go through joinWithPasswordAction (no verification email: the
 * invite proved the email); Google comes back through /invite/…/accept.
 */
export function InviteJoin({
  token,
  email,
  circleName,
  inviterName,
  googleEnabled,
}: {
  token: string
  email: string
  circleName: string
  inviterName: string | null
  googleEnabled: boolean
}) {
  const [mode, setMode] = useState<'create' | 'sign-in'>('create')
  const [state, formAction, isPending] = useActionState<JoinState, FormData>(
    joinWithPasswordAction,
    null,
  )
  const [googlePending, setGooglePending] = useState(false)
  const [googleError, setGoogleError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const error = googleError ?? state?.error

  return (
    <Card variant="raised" className="w-full max-w-md gap-0 p-6 md:p-8">
      <div className="mb-6 text-center">
        <h1 className="text-headline-sm text-on-surface">
          {inviterName ?? 'Someone'} invited you to join {circleName}
        </h1>
        <p className="text-body-sm text-on-surface-variant mt-1">
          A private circle on Tribal: only its members see what’s shared there.
        </p>
      </div>

      {googleEnabled && (
        <>
          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="w-full"
            disabled={googlePending}
            onClick={async () => {
              setGooglePending(true)
              setGoogleError(null)
              const { error } = await authClient.signIn.social({
                provider: 'google',
                callbackURL: `/invite/${token}/accept`,
                errorCallbackURL: `/invite/${token}`,
              })
              if (error) {
                setGooglePending(false)
                setGoogleError(error.message ?? 'Couldn’t open Google.')
              }
            }}
          >
            <GoogleIcon />
            {googlePending ? 'Opening Google…' : 'Continue with Google'}
          </Button>
          <p className="text-body-sm text-on-surface-variant mt-2 text-center">
            Use the Google account for {email}.
          </p>
          <div className="relative my-6 flex items-center justify-center">
            <div className="bg-outline-variant/40 h-px w-full" />
            <span className="bg-surface-container-lowest dark:bg-surface-container text-on-surface-variant absolute px-3 text-label-sm font-medium">
              or with a password
            </span>
          </div>
        </>
      )}

      <Tabs
        value={mode}
        onValueChange={(value) => setMode(value as 'create' | 'sign-in')}
        className="mb-5"
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="create">I’m new here</TabsTrigger>
          <TabsTrigger value="sign-in">I have an account</TabsTrigger>
        </TabsList>
      </Tabs>

      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="token" value={token} />
        <input type="hidden" name="mode" value={mode} />
        {mode === 'create' && (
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
        )}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email" className="text-label-md">
            Email address
          </Label>
          <Input
            id="email"
            value={email}
            readOnly
            aria-readonly
            autoComplete="email"
            className="text-on-surface-variant"
            trailingIcon={<Mail />}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password" className="text-label-md">
            {mode === 'create' ? 'Choose a password' : 'Password'}
          </Label>
          <Input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            required
            minLength={8}
            autoComplete={
              mode === 'create' ? 'new-password' : 'current-password'
            }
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
          {mode === 'create' && (
            <p className="text-body-sm text-on-surface-variant">
              At least 8 characters.
            </p>
          )}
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
          {isPending ? 'Joining…' : `Join ${circleName}`}
          {!isPending && (
            <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
          )}
        </Button>
      </form>
    </Card>
  )
}
