import * as React from 'react'

import { cn } from '@/lib/utils'

function Textarea({
  className,
  disabled,
  ...props
}: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        // Same states as Input: border, tinted border on hover, tinted
        // border plus a ring on focus.
        'bg-input border-outline-variant/60 text-foreground placeholder:text-on-surface-variant/60 hover:border-primary/50 focus-visible:border-primary/50 focus-visible:ring-ring/20 aria-invalid:border-destructive/60 aria-invalid:ring-destructive/25 flex field-sizing-content min-h-20 w-full resize-none rounded-lg border p-4 text-body-md transition-[border-color,box-shadow] duration-200 outline-none focus-visible:ring-[3px] aria-invalid:ring-[3px] data-disabled:pointer-events-none data-disabled:opacity-50',
        className,
      )}
      data-disabled={disabled}
      disabled={disabled}
      {...props}
    />
  )
}

export { Textarea }
