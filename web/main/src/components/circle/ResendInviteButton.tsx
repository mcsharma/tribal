'use client'

import { useActionState } from 'react'
import { resendInviteAction, type FormState } from '@/lib/actions/circles'

/** Sends a pending invite again (a fresh link; earlier ones keep working). */
export function ResendInviteButton({ inviteId }: { inviteId: string }) {
  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    resendInviteAction,
    null,
  )
  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="inviteId" value={inviteId} />
      {state?.ok === false && (
        <span className="text-danger-foreground text-label-sm">
          {state.error}
        </span>
      )}
      <button
        type="submit"
        disabled={isPending || state?.ok === true}
        className="border-primary/20 text-label-sm text-brand hover:bg-primary/5 rounded-full border px-3 py-1 transition-colors disabled:opacity-60"
      >
        {isPending ? 'Sending…' : state?.ok ? 'Sent' : 'Resend'}
      </button>
    </form>
  )
}
