import type * as React from 'react'

import { cn } from '@/lib/utils'

function Label({ className, ...props }: React.ComponentProps<'label'>) {
  return (
    <label
      data-slot="label"
      className={cn(
        'text-on-surface flex items-center gap-2 text-body-md font-medium select-none',
        className,
      )}
      {...props}
    />
  )
}

export { Label }
