'use client'

import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { AddMemberDialog } from './AddMemberDialog'

/** The "Add someone you know" card's button: the same dialog as the header's. */
export function AddSomeoneButton({
  circleId,
  circleName,
}: {
  circleId: string
  circleName: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="border-primary/20 text-label-md text-brand hover:bg-primary/5 mt-2 flex items-center gap-1.5 rounded-full border px-4 py-1.5 transition-colors"
      >
        Add by username or email
        <ArrowRight className="size-3.5" />
      </button>
      <AddMemberDialog
        circleId={circleId}
        circleName={circleName}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  )
}
