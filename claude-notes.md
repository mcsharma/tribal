# Claude notes

## Stack

Next.js 16 (App Router, Turbopack, Cache Components) · React 19 · TypeScript 6
· Prisma 7 + Postgres · Better Auth (email/password + Google) · SWR · Tailwind
v4 + Base UI/9ui (same design tokens as web-monorepo-scaffolding) · Zod ·
ESLint 10 · pnpm 11.

## Quick start

Prerequisites: Node ≥ 24, Docker, and pnpm via corepack (`packageManager` in
`web/package.json` pins the version).

```sh
docker compose up -d              # 1. Postgres (localhost:5433) + SeaweedFS (localhost:8333)
cp web/.env.example web/.env      # 2. defaults work as-is for local dev
cd web && pnpm install            # 3. also runs `prisma generate`
pnpm run db:migrate               # 4. apply migrations
pnpm run db:seed                  # 5. demo circles, users, posts
pnpm run dev                      # 6. http://localhost:3000
```

Log in as `alice@example.com` / `password123` (also `bob@…`, `carol@…` in the
"Friends" circle; `dave@…`, `erin@…` in "Book club"), or create an account. Google sign-in appears once `GOOGLE_CLIENT_ID` /
`GOOGLE_CLIENT_SECRET` are set in `web/.env`.

## Scripts (run from `web/`)

| Script                  | Does                                                               |
| ----------------------- | ------------------------------------------------------------------ |
| `pnpm run dev`          | `next dev` + a `tsc --watch` typecheck, side by side               |
| `pnpm run build`        | Production build (`next build`)                                    |
| `pnpm run start`        | Serve the production build                                         |
| `pnpm run typecheck`    | `tsc --noEmit` in every package (main runs `next typegen` first)   |
| `pnpm run lint` / `lint:fix` | ESLint in every package (one shared `web/eslint.config.js`)   |
| `pnpm run db:migrate`   | `prisma migrate dev` — create + apply a migration from schema edits |
| `pnpm run db:generate`  | Regenerate the Prisma client                                       |
| `pnpm run db:seed`      | Re-create demo circles, users, posts, reactions, comments (idempotent). Images in `db/prisma/seed-photos/` (gitignored, local only) become photo posts and the Friends cover |
| `pnpm run db:reset`     | Drop + re-apply all migrations (destructive). Doesn't seed: run `db:seed` after |
| `pnpm run db:studio`    | Prisma Studio                                                      |

## Architecture

### Data flow — no separate BFF

Next.js is both the frontend and the backend-for-frontend. Instead of
GraphQL, there are three server entry points, all going through one
data-access layer:

```
                         ┌──────────────── web/main ────────────────┐
 Server Components ──┐   │                                          │
 Server Actions ─────┼──►│ src/lib/dal/*  (session, permissions,    │──► @tribal/db ──► Postgres
 Route Handlers ─────┘   │   React cache(), 'use cache', → DTOs)    │    (pure queries)
   (/api/*, for SWR)     └──────────────────────────────────────────┘
```

- **`web/db` is framework-free.** Plain arguments in, rows out. No Next/React
  imports — pnpm's strict `node_modules` makes such imports fail to resolve,
  because `web/db` doesn't depend on them. That keeps it reusable from any future TS
  process (a WebSocket server, job workers, scripts).
- **`web/main/src/lib/dal/` is request-aware.** It resolves the viewer from
  the session, applies permissions/caching, and converts rows to **DTOs**
  (`lib/dal/dto.ts`). Only DTOs cross to the client: BigInt IDs → decimal
  strings, Dates → ISO strings, only the fields the UI needs.
- **`web/db` ships raw TypeScript** (`exports: ./src/index.ts`) compiled by
  Next via `transpilePackages`, so edits there hot-reload like app code. No
  build step, nothing published (`workspace:*` always resolves locally).
- **Import from `@tribal/db` only**, never from its internal files.

### Rendering — Cache Components

`cacheComponents: true` in `web/main/next.config.ts`: everything is dynamic
(per request) unless explicitly cached with `'use cache'`. Each page gets a
prerendered **static shell**; dynamic parts **stream** in behind
`<Suspense>`. Rule of thumb: anything that reads cookies/headers/params or
queries the DB uncached must sit inside a `<Suspense>` boundary — `next
build` fails loudly if it doesn't.

Which tool to reach for:

| Need | Pattern |
| --- | --- |
| Content with no per-request data | Leave it outside `<Suspense>`: it's prerendered into the static shell (e.g. the nav frame, `/dev/components`) |
| Per-request data (session, params, uncached DB reads) | Render it inside `<Suspense>`; it streams in. A DB read that touches no request API needs `await connection()` |
| Data shared by all viewers that changes rarely | `'use cache'` + `cacheTag`/`cacheLife`; invalidate with `updateTag` after a write |
| First page on the server, more in the browser | Server-render page 1, pass it to a Client Component using SWR `useSWRInfinite` with `fallbackData`; later pages come from a Route Handler |
| Writes from forms | Server Action + `useActionState`; then `updateTag` and/or SWR `mutate()` |

Note: `notFound()` inside a streamed `<Suspense>` boundary renders the
not-found UI with HTTP **200** (the shell's status is already sent) plus a
`<meta name="robots" content="noindex">` — expected with streaming.

### Auth — Better Auth

- Config: `web/main/src/lib/auth.ts`; endpoints at `/api/auth/*`; browser
  client: `lib/auth-client.ts`.
- Server Components read the viewer via `getViewer()`
  (`lib/dal/session.ts`, deduped per request). Server Actions must
  re-check auth themselves — they're public HTTP endpoints.
- Its tables (`user_nodes`, `session_nodes`, `account_nodes`,
  `verification_nodes`) live in `web/db/prisma/schema.prisma`. Better Auth
  talks to Prisma by model/field name: field names stay as Better Auth
  expects, and our `…Node` model names are mapped with `modelName` in
  `lib/auth.ts`.
- `username` is an extra user field, derived from the email at sign-up
  (`databaseHooks` in `auth.ts`); clients can't set it.
- **Ways in:** email and password (Sign up / Sign in tabs on `/`), Google
  (when `GOOGLE_CLIENT_*` are set), and invite links (below).
- **Email sign-ups must verify** before anything else: no session until the
  emailed link is clicked (it signs you in and returns to `/`). Signing in
  unverified sends a fresh link and shows "Check your inbox". Google and
  invite sign-ups arrive verified. Google sign-in with an existing account's
  email links to it only if that account is verified.
- Adding someone by email only finds **verified** accounts, so nobody can
  claim someone else's email to be added in their place.

### Environment

**One env file for the workspace: `web/.env`** (template:
`web/.env.example`). `web/db/prisma.config.ts` and `web/main/next.config.ts`
both load it with dotenv, which never overrides already-set variables — so
real environment variables (prod) win, and `web/main/.env.local` still works
for app-only overrides.

## IDs

Every primary key is a **Snowflake ID**: 64-bit, time-ordered, globally
unique, compact in URLs (e.g. `/posts/116808394517512231`).

```
| 1 sign (0) | 41 bits: ms since 2026-01-01Z | 12 bits: generator ID | 10 bits: sequence |
               ~69 years                        4096 generators          1024 IDs/ms each
```

- Minted by the Postgres function **`next_id()`** (first migration,
  `web/db/prisma/migrations/20261119000000_snowflake_ids/`) as the column
  default — so Prisma, raw SQL and any other writer get IDs automatically.
  Constants are mirrored in `web/db/src/ids.ts` (`decodeSnowflake`,
  `parseSnowflake`); keep them in sync.
- **Domain nodes** (posts, …) store it as `BIGINT`. **Better Auth's nodes**
  store the same value as `TEXT`, because Better Auth JSON-serializes those
  rows and JS `BigInt` isn't JSON-serializable. It's configured with
  `generateId: false`, so it defers to the column default.
- Time-ordered ⇒ `ORDER BY id DESC` is newest-first and `WHERE id < :cursor`
  is keyset pagination, no separate timestamp index needed.

**Generator ID ranges** — no two live generators may share one:

| Range     | Owner |
| --------- | ----- |
| 0–2047    | Postgres logical shards — the constant inside each shard's `next_id()`. Today only **0**. |
| 2048–4095 | Out-of-database generators (services, workers, batch jobs) — from config (`GENERATOR_ID`) or leased from a registry at startup. |

New node tables: `id BigInt @id @default(dbgenerated("next_id()"))`.

## Data model

Tables are documented in `web/db/prisma/schema.prisma`. The main rules:

- **Nodes and edges.** A table that generates its own ID is a node (model
  `PostNode`, table `post_nodes`); a table that connects nodes, with a
  composite key and no ID, is an edge (`ReactionEdge`, `reaction_edges`).
  This includes Better Auth's tables. Enums keep plain names.
- **Circles are secret.** A circle's posts are visible only to its members,
  so every circle read and write must check membership in `web/main/src/lib/dal/`.
  Non-members get "not found", never "forbidden", so nothing reveals that a
  circle exists.
- **A user can be in any number of circles.** Home lists them.
- **All members are equal.** Any member can add someone; `added_by_id`
  records who did.
- **Reactions and comments attach to feedback targets**, not to posts or
  comments directly. Anything people can react to or comment on owns one
  `feedback_target_nodes` row (posts and comments today) through a unique
  `target_id` column. A comment is left on a target (`parent_target_id`) and
  owns one too, which is how comments get reactions and replies. Replies go
  two levels deep (comments on posts, replies to those), an app rule.
- **Adding a reactable/commentable type** (photos, polls, …): give its table a
  `target_id` column, add a `FeedbackTargetType` value and an `owner…`
  back-relation in `schema.prisma`, a case in `findFeedbackTarget()`
  (`web/db/src/queries/targets.ts`), and attach the
  `feedback_target_nodes_delete_owned()` trigger to the new table. Reactions,
  comments, permissions and the UI then work unchanged.
- **Permissions for feedback** are one rule for every type: a target's
  `circle_id` says who can see it (`getAccessibleTarget()` in
  `web/main/src/lib/dal/feedback.ts`).
- **Counts are maintained by Postgres triggers** on `reaction_edges` and
  `comment_nodes`: `feedback_target_nodes.reaction_count` and `comment_count` (direct
  comments only, so a post's count excludes replies). Deleting a post or
  comment deletes its target, which cascades to its reactions and the
  comments on it. App code never writes counts.
- **Media** is split by kind. A post attaches `media_nodes` rows (through
  `post_media_edges`, in order), and each media row is owned by one
  kind-specific node: `photo_nodes` (storage key, dimensions) or
  `video_nodes` (status, the provider's IDs, duration, size). It's the same pattern as
  feedback targets: `findMedia()` in `web/db/src/queries/media.ts` returns a
  typed `owner`, and deleting a photo or video deletes its media row
  (`media_nodes_delete_owned()` trigger). Up to 10 photos and videos
  together per post; see "Photos and storage" and "Videos" below.

## App structure

| Route | What it is |
| --- | --- |
| `/` | Signed out: the sign-in screen (no separate login route). Signed in: redirects to the circle you last opened (cookie `tribal_last_circle`), or "start your first circle" |
| `/c/[circleId]` | The circle's feed ("Updates"): hero, posts with reactions and a discussion preview (top comment + its top reply), floating composer |
| `/c/[circleId]/members` | Members tab: a card per member (posts in the circle, added by, joined); the header's "Add member" adds by username or email |
| `GET /api/circles/[circleId]/posts?cursor=` | Feed pages for SWR "Load more" |
| `GET /api/feedback/[targetId]/comments?sort=popular\|recent&cursor=` | One page (3) of comments on any target (a post's comments, a comment's replies), loaded when expanded |
| `POST /api/media` | Upload one photo (multipart `file`) |
| `POST /api/videos` | Start a video upload: creates the video and returns a one-time Mux upload URL |
| `GET /api/videos/[mediaId]` | A video's status (synced with Mux), and when ready the signed playback info. Uploader or circle members only |
| `POST /api/webhooks/mux` | Mux's webhook (production; needs `MUX_WEBHOOK_SECRET`) |
| `/invite/[token]` | An invite link: join the circle (see "Invites") |
| `GET /invite/[token]/accept` | Joins once signed in as the invited email (Google returns here), then redirects to the circle |

- **Writes** are Server Actions in `web/main/src/lib/actions/`: create
  circle, add member, create post, set/remove reaction and add comment (both
  take any feedback target). Each re-checks the session and circle
  membership.
- **Reads** go through `web/main/src/lib/dal/` (`circles.ts`, `posts.ts`,
  `feedback.ts`),
  which check membership and return DTOs (`dto.ts`).
- **Feed updates in the browser:** a new post revalidates the feed through
  SWR; reactions and comments patch just that post (or comment) in SWR's
  cache. Reactions update instantly (`useOptimistic`) and are corrected by the
  server's answer. `components/feedback/` holds the shared pieces —
  `useReaction`, `ReactionPicker`, and `Comments` (which nests itself for
  replies) — used for posts and comments alike.

## Photos and storage

- **Upload:** the composer uploads each photo as soon as it's picked to
  `POST /api/media` (a Route Handler, since Server Actions cap bodies at
  1 MB; 20 MB limit per photo). Only the returned media IDs are sent with
  the post.
- **Processing** (`web/main/src/lib/photos.ts`, using `sharp`): rejects
  anything that isn't JPEG, PNG, WebP, GIF, AVIF or TIFF; rotates the photo
  upright; drops all metadata, including GPS; stores WebP at 1080px (feed)
  and 2048px (full) under `photos/<32 random hex chars>/`. HEIC isn't
  decodable, but iOS converts to JPEG for web uploads.
- **Storage** (`web/main/src/lib/storage.ts`) speaks the S3 API to a private
  bucket: SeaweedFS from `docker-compose` locally (credentials in
  `seaweedfs/s3.json`, dev-only), Cloudflare R2 in production (see `S3_*` in
  `web/.env.example`). In development the app creates the bucket on startup.
- **Viewing:** the browser gets signed URLs, valid 1–2 hours. The signing time
  is rounded to the hour so a photo's URL stays the same within that hour and
  browser caching works.
- **Not done yet:** photos uploaded but never posted stay in storage; they
  need a periodic cleanup job.

## Email

- `web/main/src/lib/email/send.ts`: Resend in production
  (`RESEND_API_KEY`), SMTP in development to **Mailpit** from
  `docker-compose` (`SMTP_URL`), which catches everything: inbox at
  http://localhost:8025, API at `/api/v1/…` (the browser tests read
  verification and invite links from it). `EMAIL_FROM` is the sender.
- Templates are React Email components in `lib/email/templates/`
  (verification, invite), rendered to HTML and plain text.

## Invites

- **Adding someone** (Members tab, "Add member" or the "Add someone you
  know" card): a verified account (username or email) is added right away;
  any other email gets an invitation email; an unknown username is an
  error.
- **Tables:** `circle_invite_nodes` (one per email per circle) and
  `circle_invite_link_nodes` (one per email sent, each with its own secret
  and 4-week expiry), so resending never breaks an earlier email's link. A
  link's secret is stored only as its SHA-256 (`lib/invites.ts`).
- **`/invite/<secret>`** (`app/invite/[token]`): who invited you where.
  Signed out: continue with Google, or join with a password
  (`joinWithPasswordAction`: a new account, or an existing one, marked
  verified since the link proves the email). Only the invited email can
  accept; signed in as anyone else, it asks you to switch. Expired, used
  and made-up links each get their own message.
- **Accepting** (`acceptInvite`, one transaction) adds the member (added by
  whoever invited them), marks the invite accepted and the email verified.
  Google comes back through `/invite/<secret>/accept`, which does the same
  when the emails match.
- **Pending invites** are listed on the Members tab, each with Resend.

## Videos

- **Provider: Mux.** Everything that talks to it is in
  `web/main/src/lib/video/mux.ts`, so it can be swapped. Our `video_nodes`
  row is the source of truth; it keeps Mux's IDs under generic names
  (`provider_upload_id`, `provider_asset_id`, `playback_id`).
- **Upload:** the composer asks `POST /api/videos` for a one-time upload URL
  (which creates the row, status `UPLOADING`), then the browser sends the
  file straight to Mux in resumable 5 MB chunks (`@mux/upchunk`). Never
  through our server. Limits (`lib/media-limits.ts`): 1 GB, 10 minutes
  (checked once Mux has the file; longer videos are deleted and marked
  failed), up to 1080p.
- **Status** moves `UPLOADING` → `PROCESSING` → `READY` (or `FAILED`, with a
  reason). `lib/dal/videos.ts` `syncVideo()` asks Mux whenever someone checks
  on an unfinished video: the feed and composer poll `GET /api/videos/[id]`
  every 4s until it's ready. In production Mux's webhook does the same, so
  locally no webhook (or tunnel) is needed.
- **Playback is signed:** a playback ID alone won't play. The server signs
  short-lived (12h) tokens for the video, its poster and its storyboard, and
  only for the uploader or the circle's members. The feed plays videos with
  `@mux/mux-player-react` (lazy-loaded), in the same carousel as photos.
- **Keys:** `MUX_*` in `web/.env` (see `.env.example`); use a separate Mux
  environment for development.
- **Tests:** with localStorage `tribal.testVideoUploads` = `1` (development
  only), uploads are Mux test uploads: free, watermarked, cut to 10 seconds,
  deleted after a day.
- **Not done yet:** deleting a video from Mux when its post is deleted
  (there's no post deletion yet), and cleaning up videos uploaded but never
  posted.

## Working with the database

1. Edit `web/db/prisma/schema.prisma`.
2. `pnpm run db:migrate --name <what_changed>` (from `web/`) — creates
   `prisma/migrations/<timestamp>_<name>/` and applies it.
   For SQL Prisma can't express (functions, triggers), use
   `pnpm --filter @tribal/db migrate:create --name <x>`, edit the
   generated SQL, then `pnpm run db:migrate`.
3. Add/adjust query functions in `web/db/src/queries/` and export them from
   `web/db/src/index.ts`; wrap them in `web/main/src/lib/dal/`.
4. Commit `schema.prisma` and the migration folder together. The generated
   Prisma client (`web/db/src/__generated__/`) is gitignored — it's
   regenerated on every `pnpm install`.

## Version notes

Dependencies track the latest stable releases, with these deliberate
exceptions:

- **TypeScript 6.0**, not 7.x — `typescript-eslint` (used by Next's lint
  config) supports `< 6.1`.
- **Prisma 7.x** — npm's `latest` tag points at an 8.0 release candidate.
- **ESLint 10** with Next's lint config: three of its plugins
  (`import`, `jsx-a11y`, `react`) haven't widened their peer range past
  ESLint 9 (now EOL) yet. Their rules were verified to run under 10; the
  overrides are in `web/pnpm-workspace.yaml` → `peerDependencyRules`.
- pnpm 11 refuses packages published less than a day ago
  (`minimumReleaseAge`); if `pnpm install` wants to add
  `minimumReleaseAgeExclude` entries, prefer pinning the previous release.
- `web/main/AGENTS.md` is generated and kept up to date by `next dev`
  (points AI coding agents at the version-matched docs in
  `node_modules/next/dist/docs/`). Commit it as-is.
