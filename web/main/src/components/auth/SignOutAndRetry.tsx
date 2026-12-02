'use client'

import { useState } from 'react'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'

/** Signs out and reloads the page (an invite link, offered afresh). */
export function SignOutAndRetry() {
  const [pending, setPending] = useState(false)
  return (
    <Button
      type="button"
      variant="secondary"
      disabled={pending}
      onClick={async () => {
        setPending(true)
        await authClient.signOut()
        window.location.reload()
      }}
    >
      {pending ? 'Signing out…' : 'Sign out'}
    </Button>
  )
}
