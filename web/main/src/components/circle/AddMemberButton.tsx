'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AddMemberDialog } from './AddMemberDialog'

/**
 * "Add member" in the circle header, on the Members tab only (the header is
 * shared by the circle's pages). Opens the add-or-invite form.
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
      <AddMemberDialog
        circleId={circleId}
        circleName={circleName}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  )
}
