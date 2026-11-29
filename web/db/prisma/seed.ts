// Dev fixtures: `pnpm run db:seed` (from web/). Idempotent — wipes and
// re-creates the demo data each run. Only demo users' circles and data are
// touched; anything else you created locally is left alone.
//
// Demo users (password for all: password123):
//   alice, bob, carol @example.com — circle "Friends"
//   dave, erin @example.com        — circle "Book club" (plus alice)
// Alice is in both circles; Bob and Carol can't see Book club, and Dave and
// Erin can't see Friends — so circle privacy can be checked.
//
// Photos: any images in prisma/seed-photos/ (gitignored: they're personal)
// become photo posts and the Friends cover. Needs the storage from
// docker-compose; without photos or storage, every post is text.
import { hashPassword } from 'better-auth/crypto'
import { prisma } from '../src/client'
import { createComment } from '../src/queries/comments'
import { createPost } from '../src/queries/posts'
import type { ReactionType } from '../src/__generated__/prisma/enums'
import { loadDemoPhotos, openDemoStorage, type DemoPhoto } from './seed-storage'

const DEMO_PASSWORD = 'password123'

const CIRCLES = [
  {
    name: 'Friends',
    description: 'Weekend plans, bad puns and the occasional sourdough.',
    postCount: 30,
    // Posts (by index, 0 = oldest) that get photos, when there are any.
    photoPosts: [27, 23, 18, 13, 8, 3],
    hasCover: true,
    members: [
      { name: 'Alice Johnson', email: 'alice@example.com', username: 'alice' },
      { name: 'Bob Smith', email: 'bob@example.com', username: 'bob' },
      { name: 'Carol Diaz', email: 'carol@example.com', username: 'carol' },
    ],
  },
  {
    name: 'Book club',
    description: 'One book a month, and long arguments about the ending.',
    postCount: 6,
    photoPosts: [3],
    hasCover: false,
    members: [
      { name: 'Dave Lee', email: 'dave@example.com', username: 'dave' },
      { name: 'Erin Park', email: 'erin@example.com', username: 'erin' },
    ],
  },
]

const POST_BODIES = [
  'Just moved to a new city — any coffee shop recommendations?',
  'Finished my first marathon today. Legs are jelly, heart is full.',
  'Hot take: pineapple belongs on pizza.',
  'Throwback to last summer at the lake 🌊',
  'Reading “The Pragmatic Programmer” again. Still holds up.',
  'Who else is watching the meteor shower tonight?',
  'Made sourdough from scratch. It only took three attempts!',
  'Our team shipped the new release today 🎉',
  'Looking for hiking buddies this weekend.',
  'Grateful for good friends and long dinners.',
  'Started learning the guitar. My neighbors are thrilled, I’m sure.',
  'Sunsets like this make Mondays bearable.',
]

const COMMENT_BODIES = [
  'Love this!',
  'Count me in.',
  'Haha, so true.',
  'Wish I’d been there.',
  'Congrats!!',
]

const REPLY_BODIES = ['Thanks!', 'Haha, right?', 'Next time for sure.']

// A busy thread on each circle's newest post, so the discussion's preview,
// "N more comments" and "Load N more replies" all have something to show.
const THREAD_COMMENTS = [
  'Saving this for later.',
  'This made my whole week.',
  'Wait, when was this?',
  'Okay but who took the photos?',
  'I need the recipe.',
]
const THREAD_REPLIES = [
  'Same here!',
  'Last Saturday, I think.',
  'Carol did, obviously.',
  'Seconding the recipe request.',
  'Bringing snacks next time.',
]

const REACTIONS: ReactionType[] = ['LIKE', 'LOVE', 'HAHA', 'SAD', 'ANGRY']

const PHOTO_CAPTIONS = [
  'Had to share this one.',
  'Highlight of the week, easily.',
  'Still thinking about this.',
  'Look what I found.',
]
const CAROUSEL_CAPTION = 'A few from the last couple of weeks.'

/**
 * The photos for a circle's `slot`-th photo post: one each in turn, except
 * that Friends' second photo post is a carousel of all of them (up to 10).
 */
function photosFor(photos: DemoPhoto[], circleIndex: number, slot: number) {
  if (circleIndex === 0 && slot === 1 && photos.length > 1) {
    return photos.slice(0, 10)
  }
  return [photos[(slot + circleIndex * 2) % photos.length]!]
}

async function main() {
  const emails = CIRCLES.flatMap((c) => c.members.map((m) => m.email))

  const { storage, reason } = await openDemoStorage()
  const photos = storage ? await loadDemoPhotos() : []
  if (!storage) console.warn(`Seeding without photos: ${reason}.`)

  // Demo users' photo files go with their rows (deleted below).
  if (storage) {
    const old = await prisma.photoNode.findMany({
      where: { media: { uploader: { email: { in: emails } } } },
      select: { storageKey: true },
    })
    await storage.deleteFiles(old.map((p) => p.storageKey))
  }

  // Deleting a circle cascades to its members, posts and feedback targets
  // (and so every reaction and comment in it); deleting a user cascades to
  // sessions, accounts and everything they authored.
  await prisma.circleNode.deleteMany({
    where: { members: { some: { user: { email: { in: emails } } } } },
  })
  await prisma.userNode.deleteMany({ where: { email: { in: emails } } })

  const password = await hashPassword(DEMO_PASSWORD)
  const totals = {
    users: 0,
    posts: 0,
    photos: 0,
    reactions: 0,
    comments: 0,
    replies: 0,
  }

  for (const [circleIndex, c] of CIRCLES.entries()) {
    const users = []
    for (const m of c.members) {
      const user = await prisma.userNode.create({
        data: { ...m, emailVerified: true },
      })
      // Better Auth stores email/password credentials as an Account row with
      // providerId "credential" whose accountId is the user's own ID.
      await prisma.accountNode.create({
        data: {
          userId: user.id,
          accountId: user.id,
          providerId: 'credential',
          password,
        },
      })
      users.push(user)
    }
    const [creator, ...rest] = users
    const circle = await prisma.circleNode.create({
      data: {
        name: c.name,
        description: c.description,
        createdById: creator!.id,
        members: {
          create: [
            { userId: creator!.id },
            ...rest.map((u) => ({ userId: u.id, addedById: creator!.id })),
          ],
        },
      },
    })

    // Insert sequentially, oldest first: Snowflake IDs encode insert time,
    // so the feed's ORDER BY id DESC shows the last body first. Posts and
    // comments are created through @tribal/db's helpers so each gets its
    // feedback target. Counts are filled in by database triggers.
    for (let i = 0; i < c.postCount; i++) {
      const author = users[i % users.length]!
      // A photo post when this is one of the circle's photo slots. Each post
      // gets its own copies, uploaded by its author (as the app requires).
      const slot = photos.length ? c.photoPosts.indexOf(i) : -1
      const postPhotos = slot >= 0 ? photosFor(photos, circleIndex, slot) : []
      const mediaIds: bigint[] = []
      for (const photo of postPhotos) {
        mediaIds.push(await storage!.store(author.id, photo))
      }
      totals.photos += mediaIds.length
      const text =
        slot < 0
          ? POST_BODIES[i % POST_BODIES.length]
          : postPhotos.length > 1
            ? CAROUSEL_CAPTION
            : PHOTO_CAPTIONS[slot % PHOTO_CAPTIONS.length]
      const post = await createPost({
        authorId: author.id,
        circleId: circle.id,
        body: `${text} (#${i + 1})`,
        mediaIds,
      })

      // Varied reactions from other members.
      const reactions = users
        .filter((u, j) => u.id !== author.id && (i + j) % 3 !== 0)
        .map((u, j) => ({
          targetId: post!.targetId,
          userId: u.id,
          type: REACTIONS[(i + j) % REACTIONS.length]!,
        }))
      if (reactions.length) {
        await prisma.reactionEdge.createMany({ data: reactions })
      }
      totals.reactions += reactions.length

      if (i % 3 === 0) {
        const commenters = users.filter((u) => u.id !== author.id)
        for (const [j, u] of commenters.entries()) {
          const comment = await createComment({
            parentTargetId: post!.targetId,
            circleId: circle.id,
            authorId: u.id,
            body: COMMENT_BODIES[(i + j) % COMMENT_BODIES.length]!,
          })
          totals.comments++

          // On every other commented post: the post's author reacts to the
          // first comment and replies to it.
          if (j === 0 && i % 2 === 0) {
            await prisma.reactionEdge.create({
              data: {
                targetId: comment.targetId,
                userId: author.id,
                type: 'LOVE',
              },
            })
            totals.reactions++
            await createComment({
              parentTargetId: comment.targetId,
              circleId: circle.id,
              authorId: author.id,
              body: REPLY_BODIES[i % REPLY_BODIES.length]!,
            })
            totals.replies++
          }
        }
      }
    }
    // The busy thread: comments from everyone (author included), the first
    // with five replies, reactions varied so "Popular" and "Recent" differ.
    const newest = await prisma.postNode.findFirstOrThrow({
      where: { circleId: circle.id },
      orderBy: { id: 'desc' },
    })
    for (const [k, body] of THREAD_COMMENTS.entries()) {
      const comment = await createComment({
        parentTargetId: newest.targetId,
        circleId: circle.id,
        authorId: users[k % users.length]!.id,
        body,
      })
      totals.comments++
      const fans = users.filter((_, j) => (j + k) % 4 !== 0).slice(0, k % 4)
      if (fans.length) {
        await prisma.reactionEdge.createMany({
          data: fans.map((u, j) => ({
            targetId: comment.targetId,
            userId: u.id,
            type: REACTIONS[(j + k) % 3]!,
          })),
        })
        totals.reactions += fans.length
      }
      if (k === 1) {
        for (const [r, replyBody] of THREAD_REPLIES.entries()) {
          const reply = await createComment({
            parentTargetId: comment.targetId,
            circleId: circle.id,
            authorId: users[(r + 1) % users.length]!.id,
            body: replyBody,
          })
          totals.replies++
          if (r % 2 === 0) {
            await prisma.reactionEdge.create({
              data: {
                targetId: reply.targetId,
                userId: users[r % users.length]!.id,
                type: 'LOVE',
              },
            })
            totals.reactions++
          }
        }
      }
    }

    // The cover: the first landscape photo (covers are wide), else the first.
    if (c.hasCover && photos.length) {
      const photo = photos.find((p) => p.landscape) ?? photos[0]!
      const mediaId = await storage!.store(creator!.id, photo)
      const cover = await prisma.photoNode.findUniqueOrThrow({
        where: { mediaId },
      })
      await prisma.circleNode.update({
        where: { id: circle.id },
        data: { coverPhotoId: cover.id },
      })
      totals.photos++
    }

    totals.users += users.length
    totals.posts += c.postCount
  }

  // Dave adds Alice to Book club, so she's in two circles.
  const [alice, dave] = await Promise.all(
    ['alice@example.com', 'dave@example.com'].map((email) =>
      prisma.userNode.findUniqueOrThrow({ where: { email } }),
    ),
  )
  const bookClub = await prisma.circleNode.findFirstOrThrow({
    where: { name: 'Book club', members: { some: { userId: dave!.id } } },
  })
  await prisma.circleMemberEdge.create({
    data: { circleId: bookClub.id, userId: alice!.id, addedById: dave!.id },
  })

  console.log(
    `Seeded ${CIRCLES.length} circles, ${totals.users} users, ${totals.posts} posts ` +
      `(${totals.photos} photos from ${photos.length} in prisma/seed-photos), ` +
      `${totals.reactions} reactions, ${totals.comments} comments, ${totals.replies} replies. ` +
      `Password for all: ${DEMO_PASSWORD}`,
  )
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
