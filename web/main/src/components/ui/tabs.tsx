'use client'

import * as React from 'react'
import { Tabs as BaseTabs } from '@base-ui/react/tabs'

import { cn } from '@/lib/utils'

type TabsVariant = 'capsule' | 'underline'

type TabsContext = {
  variant: TabsVariant
}

const TabsContext = React.createContext<TabsContext | null>(null)

const useTabs = () => {
  const context = React.useContext(TabsContext)

  if (!context) {
    throw new Error('useTabs must be used within a Tabs')
  }

  return context
}

function Tabs({
  variant = 'capsule',
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.Root> & {
  variant?: TabsVariant
}) {
  return (
    <TabsContext.Provider value={{ variant }}>
      <BaseTabs.Root
        data-slot="tabs"
        className={cn('flex flex-col gap-2', className)}
        {...props}
      />
    </TabsContext.Provider>
  )
}

function TabsList({
  className,
  children,
  ...props
}: React.ComponentProps<typeof BaseTabs.List>) {
  const { variant } = useTabs()

  return (
    <BaseTabs.List
      data-slot="tabs-list"
      className={cn(
        'text-on-surface-variant relative z-0 inline-flex w-fit items-center justify-center',
        variant === 'capsule'
          ? 'bg-surface-container-high dark:bg-surface-container-lowest h-11 gap-x-1 rounded-lg p-1'
          : 'gap-x-6',
        className,
      )}
      {...props}
    >
      {children}
      <TabIndicator />
    </BaseTabs.List>
  )
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.Tab>) {
  const { variant } = useTabs()

  return (
    <BaseTabs.Tab
      data-slot="tabs-trigger"
      className={cn(
        'text-on-surface-variant hover:text-on-surface focus-visible:ring-ring/30 z-[1] inline-flex flex-1 items-center justify-center gap-1.5 text-nowrap whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
        variant === 'capsule'
          ? 'data-active:text-on-surface h-full rounded-md px-4 text-label-md'
          : 'data-active:text-brand pb-1.5 text-label-lg',
        className,
      )}
      {...props}
    />
  )
}

function TabIndicator({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.Indicator>) {
  const { variant } = useTabs()

  return (
    <BaseTabs.Indicator
      data-slot="tab-indicator"
      className={cn(
        'absolute left-0 w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] -translate-y-1/2 transition-all duration-200 ease-in-out',
        variant === 'underline'
          ? 'bg-brand top-full z-10 h-0.5 rounded-full'
          : 'bg-surface-container-lowest dark:bg-surface-container-high top-1/2 -z-[1] h-[var(--active-tab-height)] rounded-md shadow-sm',
        className,
      )}
      {...props}
    />
  )
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.Panel>) {
  return (
    <BaseTabs.Panel
      data-slot="tabs-content"
      className={cn('flex-1 outline-none', className)}
      {...props}
    />
  )
}

export { Tabs, TabsContent, TabsList, TabsTrigger }
