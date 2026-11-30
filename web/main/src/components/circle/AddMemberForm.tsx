'use client'

import { useActionState } from 'react'
import { addMemberAction, type FormState } from '@/lib/actions/circles'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function AddMemberForm({ circleId }: { circleId: string }) {
  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    addMemberAction,
    null,
  )
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="circleId" value={circleId} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="member-identifier" className="text-label-md">
          Username or email
        </Label>
        <Input
          id="member-identifier"
          name="identifier"
          placeholder="@username or name@example.com"
          required
          autoComplete="off"
          aria-invalid={state?.ok === false || undefined}
        />
      </div>
      {state?.ok === false && (
        <Alert variant="danger">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      {state?.ok && (
        <Alert variant="success">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" size="lg" disabled={isPending} className="self-end">
        {isPending ? 'Adding…' : 'Add'}
      </Button>
    </form>
  )
}
