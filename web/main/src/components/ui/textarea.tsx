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
        // Same filled, borderless style as Input.
        'bg-input border-outline-variant/60 text-foreground placeholder:text-on-surface-variant/60 focus-visible:ring-ring/25 aria-invalid:ring-destructive/40 flex field-sizing-content min-h-20 w-full resize-none rounded-lg border p-4 text-body-md transition-[border-color,box-shadow] duration-200 outline-none focus-visible:border-transparent focus-visible:ring-[3px] aria-invalid:border-transparent aria-invalid:ring-[3px] data-disabled:pointer-events-none data-disabled:opacity-50',
        className,
      )}
      data-disabled={disabled}
      disabled={disabled}
      {...props}
    />
  )
}

export { Textarea }
