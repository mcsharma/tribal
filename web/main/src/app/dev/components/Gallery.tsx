'use client'

import { useEffect, useState } from 'react'
import {
  AtSign,
  CircleCheck,
  Eye,
  ImagePlus,
  Info,
  Lock,
  Mail,
  MessageCircle,
  Moon,
  MoreHorizontal,
  Heart,
  Send,
  Sun,
  TriangleAlert,
  UserPlus,
  X,
} from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback, AvatarGroup } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress, ProgressValue } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export function Gallery() {
  const [dark, setDark] = useState(false)

  // The theme applies to the whole document (`.dark` on <html>); undo it when
  // leaving the page so the rest of the app stays light.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    return () => document.documentElement.classList.remove('dark')
  }, [dark])

  return (
    <TooltipProvider>
      <div className="flex flex-col gap-10 pb-16">
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="text-label-sm text-on-surface-variant uppercase">
              Development
            </p>
            <h1 className="text-headline-lg">Components</h1>
            <p className="text-on-surface-variant">
              The Fireside Hearth theme from Stitch, on every UI component.
            </p>
          </div>
          <Button
            variant="surface"
            size="md"
            onClick={() => setDark((d) => !d)}
            aria-pressed={dark}
          >
            {dark ? <Sun /> : <Moon />}
            {dark ? 'Light' : 'Dark'}
          </Button>
        </header>

        <Colors />
        <Typography />
        <Buttons />
        <Inputs />
        <TabsDemo />
        <Badges />
        <Alerts />
        <Cards />
        <Avatars />
        <Overlays />
        <Loading />
      </div>
    </TooltipProvider>
  )
}

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-headline-sm">{title}</h2>
      {children}
    </section>
  )
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>
}

// ─── Foundations ─────────────────────────────────────────────────────────

const SURFACES = [
  ['surface', 'bg-surface'],
  ['container-lowest', 'bg-surface-container-lowest'],
  ['container-low', 'bg-surface-container-low'],
  ['container', 'bg-surface-container'],
  ['container-high', 'bg-surface-container-high'],
  ['container-highest', 'bg-surface-container-highest'],
] as const

const SEMANTIC = [
  ['primary', 'bg-primary'],
  ['primary-hover', 'bg-primary-hover'],
  ['brand (text)', 'bg-brand'],
  ['on-surface', 'bg-on-surface'],
  ['on-surface-variant', 'bg-on-surface-variant'],
  ['outline-variant', 'bg-outline-variant'],
] as const

const TONES = [
  ['success · sage', 'bg-success text-success-foreground'],
  ['warning · amber', 'bg-warning text-warning-foreground'],
  ['tonal · terracotta', 'bg-tonal text-tonal-foreground'],
  ['info · neutral', 'bg-info text-info-foreground'],
  ['danger', 'bg-danger text-danger-foreground'],
] as const

function Colors() {
  return (
    <Section title="Colors">
      <p className="text-body-sm text-on-surface-variant">
        Surface tiers (page → cards → raised modules)
      </p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {SURFACES.map(([name, cls]) => (
          <Swatch key={name} name={name} className={cls} />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {SEMANTIC.map(([name, cls]) => (
          <Swatch key={name} name={name} className={cls} />
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {TONES.map(([name, cls]) => (
          <span
            key={name}
            className={`text-label-md rounded-lg px-3 py-2 ${cls}`}
          >
            {name}
          </span>
        ))}
      </div>
    </Section>
  )
}

function Swatch({ name, className }: { name: string; className: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div
        className={`ring-outline-variant/60 h-12 rounded-lg ring-1 ${className}`}
      />
      <span className="text-label-sm text-on-surface-variant">{name}</span>
    </div>
  )
}

function Typography() {
  return (
    <Section title="Typography">
      <Card variant="flat">
        <CardContent className="flex flex-col gap-3">
          <p className="font-heading text-display-lg">Sunday Suppers</p>
          <p className="font-heading text-headline-lg">Welcome back home</p>
          <p className="font-heading text-headline-md">Circle Dialogue</p>
          <p className="font-heading text-headline-sm">The Sunroom</p>
          <p className="text-body-lg">
            A private home for your closest people. No algorithms, no public
            feeds.
          </p>
          <p className="text-body-md">
            Found the secret trail loop near the waterfall! Next time we have to
            bring the dogs.
          </p>
          <p className="text-body-sm text-on-surface-variant">
            Added by Maya Lin · 3 months ago
          </p>
          <p className="text-label-lg">Label large · Share with Circle</p>
          <p className="text-label-md">Label medium · Members (6)</p>
          <p className="text-label-sm text-on-surface-variant uppercase">
            Label small · Private sanctuary
          </p>
        </CardContent>
      </Card>
    </Section>
  )
}

// ─── Controls ────────────────────────────────────────────────────────────

function Buttons() {
  return (
    <Section title="Buttons">
      <Row>
        <Button size="md">
          Share with Circle <Send />
        </Button>
        <Button size="md" variant="secondary">
          Continue with Google
        </Button>
        <Button size="md" variant="surface">
          <UserPlus className="text-brand" /> Invite friend
        </Button>
        <Button size="md" variant="tonal">
          <Heart className="fill-current" /> Loved
        </Button>
        <Button size="md" variant="ghost">
          <MessageCircle /> Comment
        </Button>
        <Button size="md" variant="outline">
          Outline
        </Button>
        <Button size="md" variant="link">
          Forgot password?
        </Button>
        <Button size="md" variant="destructive">
          Leave circle
        </Button>
      </Row>
      <Row>
        <Button size="sm">Small</Button>
        <Button size="md">Medium</Button>
        <Button size="lg">Enter Your Circles</Button>
        <Button size="icon-sm" variant="ghost" aria-label="More">
          <MoreHorizontal />
        </Button>
        <Button size="icon-md" variant="secondary" aria-label="Add photo">
          <ImagePlus />
        </Button>
        <Button size="icon-lg" aria-label="Send">
          <Send />
        </Button>
        <Button size="md" disabled>
          Disabled
        </Button>
      </Row>
    </Section>
  )
}

function Inputs() {
  return (
    <Section title="Inputs">
      <Card variant="raised">
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="g-email">Email Address</Label>
            <Input
              id="g-email"
              type="email"
              placeholder="you@domain.com"
              trailingIcon={<Mail />}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="g-password">Password</Label>
            <Input
              id="g-password"
              type="password"
              defaultValue="password123"
              trailingIcon={<Eye />}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="g-member">Add by username or email</Label>
            <Input
              id="g-member"
              placeholder="@username or name@example.com"
              leadingIcon={<AtSign />}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="g-invalid">Invalid</Label>
            <Input id="g-invalid" defaultValue="not-an-email" aria-invalid />
          </div>
          <Textarea placeholder="What's on your mind today?" />
          <div className="flex items-center justify-between">
            <Label>
              <Checkbox defaultChecked /> Remember this device
            </Label>
            <Button variant="link" size="sm" className="px-0">
              Forgot password?
            </Button>
          </div>
          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-body-sm text-on-surface-variant">
              or continue with email
            </span>
            <Separator className="flex-1" />
          </div>
          <Input disabled placeholder="Disabled" />
        </CardContent>
      </Card>
    </Section>
  )
}

function TabsDemo() {
  return (
    <Section title="Tabs">
      <Tabs defaultValue="signin" className="w-full max-w-sm">
        <TabsList className="w-full">
          <TabsTrigger value="signin">Sign In</TabsTrigger>
          <TabsTrigger value="signup">Sign Up</TabsTrigger>
        </TabsList>
        <TabsContent
          value="signin"
          className="text-body-sm text-on-surface-variant"
        >
          Segmented (capsule) tabs.
        </TabsContent>
        <TabsContent
          value="signup"
          className="text-body-sm text-on-surface-variant"
        >
          Sign-up panel.
        </TabsContent>
      </Tabs>
      <Tabs defaultValue="feed" variant="underline">
        <TabsList>
          <TabsTrigger value="feed">Feed</TabsTrigger>
          <TabsTrigger value="members">
            Members (6)
            <span className="bg-brand size-2 rounded-full" />
          </TabsTrigger>
          <TabsTrigger value="kitchen">Shared Kitchen &amp; Trails</TabsTrigger>
        </TabsList>
      </Tabs>
    </Section>
  )
}

function Badges() {
  return (
    <Section title="Badges">
      <Row>
        <Badge>Primary</Badge>
        <Badge variant="secondary">7 companions</Badge>
        <Badge variant="success">New</Badge>
        <Badge variant="success">
          <span className="size-1.5 rounded-full bg-current" /> 4 online
        </Badge>
        <Badge variant="warning">Circle co-founder</Badge>
        <Badge variant="tonal">Author</Badge>
        <Badge variant="info">Info</Badge>
        <Badge variant="danger">Failed</Badge>
        <Badge variant="outline">Outline</Badge>
      </Row>
    </Section>
  )
}

function Alerts() {
  const [shown, setShown] = useState(true)
  return (
    <Section title="Alerts">
      {shown && (
        <Alert variant="success">
          <CircleCheck />
          <AlertDescription className="pr-6">
            <p>
              <strong>@jordan</strong> has been added to{' '}
              <strong>Sunday Suppers &amp; Hikes</strong>. They can now view and
              share moments.
            </p>
          </AlertDescription>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setShown(false)}
            className="absolute top-3 right-3 opacity-70 hover:opacity-100"
          >
            <X className="size-4" />
          </button>
        </Alert>
      )}
      <Alert>
        <Lock />
        <AlertDescription>
          <p>
            <strong className="text-foreground">Purely private:</strong> All
            circles require an invite from someone you already know.
          </p>
        </AlertDescription>
      </Alert>
      <Alert variant="warning">
        <TriangleAlert />
        <AlertTitle>Some photos are still uploading</AlertTitle>
        <AlertDescription>
          Your post will go out when they finish.
        </AlertDescription>
      </Alert>
      <Alert variant="danger">
        <Info />
        <AlertTitle>Couldn’t add Dave</AlertTitle>
        <AlertDescription>
          No one with that username or email has an account yet.
        </AlertDescription>
      </Alert>
    </Section>
  )
}

function Cards() {
  return (
    <Section title="Cards">
      <Card>
        <CardHeader>
          <CardTitle>Sunday Suppers &amp; Hikes</CardTitle>
          <CardDescription>6 close friends · All members equal</CardDescription>
          <CardAction>
            <Button variant="surface">
              <UserPlus className="text-brand" /> Invite friend
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          Default card: warm linen on the page, for feed posts and member rows.
        </CardContent>
      </Card>
      <Card variant="raised">
        <CardHeader>
          <CardTitle>Welcome back home</CardTitle>
          <CardDescription>
            Step inside your circle’s gathering spot.
          </CardDescription>
        </CardHeader>
        <CardContent>
          Raised card: white with a soft halo, for the composer and sign-in.
        </CardContent>
        <CardFooter className="justify-end gap-2">
          <Button variant="ghost">Cancel</Button>
          <Button>Continue</Button>
        </CardFooter>
      </Card>
      <Card variant="flat">
        <CardContent>Flat card: no shadow, for nested panels.</CardContent>
      </Card>
    </Section>
  )
}

function Avatars() {
  return (
    <Section title="Avatars">
      <Row>
        <Avatar size="xs">
          <AvatarFallback>ML</AvatarFallback>
        </Avatar>
        <Avatar size="sm">
          <AvatarFallback>ML</AvatarFallback>
        </Avatar>
        <Avatar size="md">
          <AvatarFallback>ML</AvatarFallback>
        </Avatar>
        <Avatar size="lg">
          <AvatarFallback>ML</AvatarFallback>
        </Avatar>
        <div className="flex items-center gap-2">
          <AvatarGroup>
            <Avatar size="sm">
              <AvatarFallback className="bg-tonal text-tonal-foreground">
                EV
              </AvatarFallback>
            </Avatar>
            <Avatar size="sm">
              <AvatarFallback className="bg-success text-success-foreground">
                JL
              </AvatarFallback>
            </Avatar>
            <Avatar size="sm">
              <AvatarFallback className="bg-warning text-warning-foreground">
                MT
              </AvatarFallback>
            </Avatar>
          </AvatarGroup>
          <span className="text-body-sm text-on-surface-variant">
            Elena, Julian, and Maya smiled at this
          </span>
        </div>
      </Row>
    </Section>
  )
}

// ─── Overlays & loading ──────────────────────────────────────────────────

function Overlays() {
  return (
    <Section title="Menus, dialogs, tooltips">
      <Row>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon-md" aria-label="More" />}
          >
            <MoreHorizontal />
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>Member</DropdownMenuLabel>
            <DropdownMenuItem>View profile</DropdownMenuItem>
            <DropdownMenuItem>Mute updates</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive">
              Remove from circle
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Dialog>
          <DialogTrigger render={<Button variant="secondary" size="md" />}>
            Open dialog
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Leave this circle quietly?</DialogTitle>
              <DialogDescription>
                You’ll stop seeing its posts. Anyone in the circle can add you
                back later.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="ghost" size="md" />}>
                Stay
              </DialogClose>
              <DialogClose render={<Button variant="destructive" size="md" />}>
                Leave circle
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Tooltip>
          <TooltipTrigger render={<Button variant="surface" size="md" />}>
            Hover me
          </TooltipTrigger>
          <TooltipContent>Visible only to 8 friends</TooltipContent>
        </Tooltip>
      </Row>
    </Section>
  )
}

function Loading() {
  return (
    <Section title="Progress & skeleton">
      <Progress value={84} className="max-w-sm">
        <ProgressValue className="max-w-sm" />
      </Progress>
      <Card>
        <CardContent className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </CardContent>
      </Card>
    </Section>
  )
}
