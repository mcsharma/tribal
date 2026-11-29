import * as React from 'react'
import { Button as BaseButton } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

// Stitch "Fireside Hearth" buttons: 8px corners, label typography, a slight
// press-down on click.
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-sans text-label-md transition-all duration-200 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30 active:scale-[0.98] data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        /** Terracotta call to action. */
        default:
          'bg-primary text-primary-foreground shadow-sm hover:bg-primary-hover',
        /** Sand-tinted, for secondary actions ("Continue with Google"). */
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-surface-container-highest',
        /** Raised on the page surface ("Invite friend"). */
        surface:
          'bg-surface text-on-surface shadow-sm hover:bg-surface-container',
        /** Soft terracotta pill state ("Loved"). */
        tonal: 'bg-tonal text-tonal-foreground hover:bg-tonal/80',
        /** Quiet: transparent until hovered. */
        ghost: 'text-foreground hover:bg-accent hover:text-accent-foreground',
        outline:
          'border border-outline-variant bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground',
        link: 'text-brand hover:underline active:scale-100',
        destructive:
          'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/85 focus-visible:ring-destructive/30',
      },
      size: {
        sm: 'h-8 px-3 gap-1.5',
        md: 'h-10 px-5',
        lg: 'h-12 px-6 text-label-lg',
        'icon-sm': "size-8 [&_svg:not([class*='size-'])]:size-4",
        'icon-md': "size-10 [&_svg:not([class*='size-'])]:size-5",
        'icon-lg': "size-12 [&_svg:not([class*='size-'])]:size-5",
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'sm',
    },
  },
)

type ButtonProps = VariantProps<typeof buttonVariants> &
  React.ComponentProps<typeof BaseButton>

function Button({ className, variant, size, ...props }: ButtonProps) {
  return (
    <BaseButton
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
export type { ButtonProps }
