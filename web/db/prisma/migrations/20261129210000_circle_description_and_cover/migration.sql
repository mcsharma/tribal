-- Circle header: an optional one-line description and cover photo.
-- Both nullable, so existing circles are unaffected.
ALTER TABLE "circle_nodes"
  ADD COLUMN "description" TEXT,
  ADD COLUMN "cover_photo_id" BIGINT;

-- Deleting the photo clears the cover; the circle keeps its gradient.
ALTER TABLE "circle_nodes" ADD CONSTRAINT "circle_nodes_cover_photo_id_fkey"
  FOREIGN KEY ("cover_photo_id") REFERENCES "photo_nodes"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
