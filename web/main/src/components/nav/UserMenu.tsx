'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Check, ChevronDown, LogOut, Plus } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { LAST_CIRCLE_COOKIE } from '@/lib/last-circle'
import type { CircleDTO, UserSummaryDTO } from '@/lib/dal/dto'
import { cn } from '@/lib/utils'
import { UserAvatar } from '@/components/UserAvatar'
import { CreateCircleForm } from '@/components/circle/CreateCircleForm'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

/** The viewer's pill: switch circles, start one, sign out. */
export function UserMenu({
  viewer,
  circles,
  className,
}: {
  viewer: UserSummaryDTO
  circles: CircleDTO[]
  className?: string
}) {
  const pathname = usePathname()
  const currentId = pathname.match(/^\/c\/(\d+)/)?.[1]
  const [creating, setCreating] = useState(false)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          className={cn(
            'bg-surface-container-low hover:bg-surface-container text-label-md text-on-surface focus-visible:ring-ring/30 flex items-center gap-2 rounded-full py-1 pr-3 pl-1 transition-colors outline-none focus-visible:ring-[3px]',
            className,
          )}
          aria-label="Account and circles"
        >
          <UserAvatar user={viewer} size="xs" />
          <span className="hidden md:inline">@{viewer.username}</span>
          <ChevronDown className="text-on-surface-variant size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Your circles</DropdownMenuLabel>
            {circles.map((circle) => (
              <DropdownMenuItem
                key={circle.id}
                render={<Link href={`/c/${circle.id}`} />}
              >
                <span className="min-w-0 flex-1 truncate">{circle.name}</span>
                {circle.id === currentId && (
                  <Check className="text-brand" aria-label="Current" />
                )}
              </DropdownMenuItem>
            ))}
            <DropdownMenuItem onClick={() => setCreating(true)}>
              <Plus />
              Start a new circle
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={async () => {
              await authClient.signOut()
              // Don't send the next person on this browser to our circle.
              document.cookie = `${LAST_CIRCLE_COOKIE}=; path=/; max-age=0`
              // A full page load to the sign-in screen (home, when signed
              // out), on purpose: it also drops this tab's cached feed and
              // comments. (push + refresh raced and could leave you on a
              // 404 of the circle you were in.)
              // eslint-disable-next-line @next/next/no-location-assign-relative-destination
              window.location.assign('/')
            }}
          >
            <LogOut />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start a circle</DialogTitle>
            <DialogDescription>
              A private group. Only its members can see what’s posted in it.
            </DialogDescription>
          </DialogHeader>
          <CreateCircleForm />
        </DialogContent>
      </Dialog>
    </>
  )
}
