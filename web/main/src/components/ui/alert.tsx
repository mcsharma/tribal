import type * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const alertVariants = cva(
  // Stitch banners: filled tone, no border, 8px corners.
  'relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-lg px-4 py-3 text-body-sm has-[>svg]:grid-cols-[calc(var(--spacing)*5)_1fr] has-[>svg]:gap-x-3 [&>svg]:size-5 [&>svg]:text-current',
  {
    variants: {
      variant: {
        /** Quiet neutral note ("Purely private: …"). */
        default:
          'bg-muted text-foreground [&_*[data-slot=alert-description]]:text-muted-foreground',
        success:
          'bg-success text-success-foreground [&_*[data-slot=alert-description]]:text-success-foreground/85',
        warning:
          'bg-warning text-warning-foreground [&_*[data-slot=alert-description]]:text-warning-foreground/85',
        danger:
          'bg-danger text-danger-foreground [&_*[data-slot=alert-description]]:text-danger-foreground/85',
        info: 'bg-info text-info-foreground [&_*[data-slot=alert-description]]:text-info-foreground/85',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

function Alert({
  className,
  variant,
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<'h4'>) {
  return (
    <h4
      data-slot="alert-title"
      className={cn('col-start-2 min-h-5 text-label-md', className)}
      {...props}
    />
  )
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-description"
      className={cn('col-start-2 grid justify-items-start gap-1', className)}
      {...props}
    />
  )
}

export { Alert, AlertDescription, AlertTitle }
