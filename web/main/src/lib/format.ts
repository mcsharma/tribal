// Date formatting shared by server and client. Server and browser may be in
// different time zones (and relative times move on), so elements rendering
// these need suppressHydrationWarning.

const time = new Intl.DateTimeFormat('en-US', { timeStyle: 'short' })
const monthDay = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
})
const fullDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' })
const monthYear = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  year: 'numeric',
})

const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

/**
 * Conversational timestamps: "Just now", "12m ago", "Today at 4:18 PM",
 * "Yesterday at 4:18 PM", "Nov 3 at 4:18 PM", and "Nov 3, 2025" for
 * earlier years.
 */
export function formatWhen(iso: string, now = new Date()) {
  const date = new Date(iso)
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000)
  if (days === 0) return `Today at ${time.format(date)}`
  if (days === 1) return `Yesterday at ${time.format(date)}`
  if (date.getFullYear() === now.getFullYear()) {
    return `${monthDay.format(date)} at ${time.format(date)}`
  }
  return fullDate.format(date)
}

/** Full date and time, for tooltips. */
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

export const formatMonthYear = (iso: string) => monthYear.format(new Date(iso))
