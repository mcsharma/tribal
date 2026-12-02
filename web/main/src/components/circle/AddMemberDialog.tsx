'use client'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AddMemberForm } from './AddMemberForm'

/**
 * Add someone to a circle: someone on Tribal is added right away (by
 * username or email); anyone else is emailed an invite.
 */
export function AddMemberDialog({
  circleId,
  circleName,
  open,
  onOpenChange,
}: {
  circleId: string
  circleName: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a member</DialogTitle>
          <DialogDescription>
            They’ll see everything shared in {circleName}, and can add people
            too. Not on Tribal yet? Enter their email and we’ll send an invite.
          </DialogDescription>
        </DialogHeader>
        <AddMemberForm circleId={circleId} />
      </DialogContent>
    </Dialog>
  )
}
