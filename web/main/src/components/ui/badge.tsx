import type * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const badgeVariants = cva(
  // Stitch pills: fully rounded, label-sm type, tinted fills, no borders.
  'inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full px-2.5 py-0.5 text-label-sm whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground',
        /** Neutral sand ("7 companions"). */
        secondary: 'bg-secondary text-secondary-foreground',
        outline: 'border border-outline-variant text-on-surface-variant',
        /** Sage ("New", "4 online"). */
        success: 'bg-success text-success-foreground',
        /** Amber ("Circle co-founder"). */
        warning: 'bg-warning text-warning-foreground',
        info: 'bg-info text-info-foreground',
        danger: 'bg-danger text-danger-foreground',
        /** Soft terracotta ("Author"). */
        tonal: 'bg-tonal text-tonal-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
