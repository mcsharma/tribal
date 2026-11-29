import AppNotFound from './(app)/not-found'

// Unmatched URLs render here, outside the (app) layout; notFound() calls in
// product pages use (app)/not-found.tsx and keep the nav bar.
export default function NotFound() {
  return (
    <main className="mx-auto max-w-[680px] px-4 py-6">
      <AppNotFound />
    </main>
  )
}
