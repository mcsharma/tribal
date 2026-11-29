'use client'

import { useActionState } from 'react'
import { createCircleAction, type FormState } from '@/lib/actions/circles'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function CreateCircleForm() {
  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    createCircleAction,
    null,
  )
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="circle-name" className="text-label-md">
          Circle name
        </Label>
        <Input
          id="circle-name"
          name="name"
          placeholder="e.g. College friends"
          required
          maxLength={60}
          aria-invalid={state?.ok === false || undefined}
        />
      </div>
      {state?.ok === false && (
        <Alert variant="danger">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" size="lg" disabled={isPending} className="self-end">
        {isPending ? 'Creating…' : 'Create circle'}
      </Button>
    </form>
  )
}
