-- Separate nodes per media kind: media_nodes keeps only what every kind
-- shares (so a post's photos and videos stay one ordered list); photo fields
-- move to photo_nodes, and video_nodes is added for video upload later.
-- Hand-written so existing photos are kept: each media row gets a photo_nodes
-- row with its fields before they're dropped from media_nodes.

-- ─── New types and tables

ALTER TYPE "media_kind" ADD VALUE 'VIDEO';

CREATE TYPE "video_status" AS ENUM ('UPLOADING', 'PROCESSING', 'READY', 'FAILED');

CREATE TABLE "photo_nodes" (
    "id" BIGINT NOT NULL DEFAULT next_id(),
    "media_id" BIGINT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "photo_nodes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "video_nodes" (
    "id" BIGINT NOT NULL DEFAULT next_id(),
    "media_id" BIGINT NOT NULL,
    "status" "video_status" NOT NULL DEFAULT 'UPLOADING',
    "duration_ms" INTEGER,
    "width" INTEGER,
    "height" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "video_nodes_pkey" PRIMARY KEY ("id")
);

-- ─── Backfill: every existing media row is a photo

INSERT INTO "photo_nodes" ("media_id", "storage_key", "mime_type", "width", "height", "size_bytes", "created_at")
SELECT "id", "storage_key", "mime_type", "width", "height", "size_bytes", "created_at" FROM "media_nodes";

-- ─── Drop the moved columns

DROP INDEX "media_nodes_storage_key_key";
ALTER TABLE "media_nodes" DROP COLUMN "height",
DROP COLUMN "mime_type",
DROP COLUMN "size_bytes",
DROP COLUMN "storage_key",
DROP COLUMN "width";

-- ─── Indexes and foreign keys (as Prisma generates them)

CREATE UNIQUE INDEX "photo_nodes_media_id_key" ON "photo_nodes"("media_id");
CREATE UNIQUE INDEX "photo_nodes_storage_key_key" ON "photo_nodes"("storage_key");
CREATE UNIQUE INDEX "video_nodes_media_id_key" ON "video_nodes"("media_id");

ALTER TABLE "photo_nodes" ADD CONSTRAINT "photo_nodes_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media_nodes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "video_nodes" ADD CONSTRAINT "video_nodes_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media_nodes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ─── Cleanup trigger
-- Deleting a photo/video deletes its media row, which cascades to its
-- post_media_edges row (detaching it from the post). Attach it to every
-- table that owns a media row.

CREATE FUNCTION media_nodes_delete_owned() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM media_nodes WHERE id = OLD.media_id;
  RETURN NULL;
END;
$$;

CREATE TRIGGER photo_nodes_delete_media
AFTER DELETE ON photo_nodes
FOR EACH ROW EXECUTE FUNCTION media_nodes_delete_owned();

CREATE TRIGGER video_nodes_delete_media
AFTER DELETE ON video_nodes
FOR EACH ROW EXECUTE FUNCTION media_nodes_delete_owned();
