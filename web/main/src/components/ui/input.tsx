import * as React from 'react'
import { Input as BaseInput } from '@base-ui/react/input'

import { cn } from '@/lib/utils'

interface InputProps extends React.ComponentProps<typeof BaseInput> {
  inputContainerClassName?: string
  leadingIcon?: React.ReactNode
  trailingIcon?: React.ReactNode
}

function Input({
  inputContainerClassName,
  className,
  type,
  leadingIcon,
  trailingIcon,
  disabled,
  ...props
}: InputProps) {
  return (
    <div
      className={cn(
        'group relative w-full has-[[data-slot=input][data-disabled]]:pointer-events-none has-[[data-slot=input][data-disabled]]:opacity-50',
        inputContainerClassName,
      )}
      data-slot="input-container"
    >
      {leadingIcon && (
        <span
          data-slot="input-leading-icon"
          className="text-on-surface-variant absolute top-1/2 left-3.5 shrink-0 -translate-y-1/2 [&_svg]:shrink-0 [&_svg:not([class*='pointer-events-'])]:pointer-events-none [&_svg:not([class*='size-'])]:size-4"
        >
          {leadingIcon}
        </span>
      )}
      <BaseInput
        type={type}
        data-slot="input"
        className={cn(
          // Stitch inputs: filled, borderless, 8px corners; focus lifts the
          // fill and adds a soft terracotta ring.
          'bg-input text-foreground placeholder:text-on-surface-variant/60 selection:bg-primary selection:text-primary-foreground file:text-foreground focus-visible:bg-surface-container-lowest focus-visible:ring-ring/25 aria-invalid:ring-destructive/40 flex h-11 w-full min-w-0 rounded-lg px-4 text-body-md shadow-inner shadow-on-surface/[0.03] transition-[background-color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-label-md focus-visible:ring-[3px] aria-invalid:ring-[3px]',
          leadingIcon && 'pl-11',
          trailingIcon && 'pr-11',
          className,
        )}
        disabled={disabled}
        {...props}
      />
      {trailingIcon && (
        <span
          data-slot="input-trailing-icon"
          className="text-on-surface-variant absolute top-1/2 right-3.5 shrink-0 -translate-y-1/2 [&_svg]:shrink-0 [&_svg:not([class*='pointer-events-'])]:pointer-events-none [&_svg:not([class*='size-'])]:size-4"
        >
          {trailingIcon}
        </span>
      )}
    </div>
  )
}

export { Input }
