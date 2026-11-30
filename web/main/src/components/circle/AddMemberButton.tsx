'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AddMemberForm } from './AddMemberForm'

/**
 * "Add member" in the circle header, on the Members tab only (the header is
 * shared by the circle's pages). Opens the add-by-username-or-email form.
 */
export function AddMemberButton({
  circleId,
  circleName,
}: {
  circleId: string
  circleName: string
}) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  if (!pathname.endsWith('/members')) return null

  return (
    <>
      <Button size="md" onClick={() => setOpen(true)} className="shrink-0">
        <UserPlus />
        Add member
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add a member</DialogTitle>
            <DialogDescription>
              They’ll see everything shared in {circleName}, and can add people
              too.
            </DialogDescription>
          </DialogHeader>
          <AddMemberForm circleId={circleId} />
        </DialogContent>
      </Dialog>
    </>
  )
}
