-- Videos are hosted by a provider (Mux). video_nodes is still unused, so the
-- required upload ID can be added without a default.
ALTER TABLE "video_nodes"
  ADD COLUMN "provider_upload_id" TEXT NOT NULL,
  ADD COLUMN "provider_asset_id" TEXT,
  ADD COLUMN "playback_id" TEXT,
  ADD COLUMN "error" TEXT;

CREATE UNIQUE INDEX "video_nodes_provider_upload_id_key" ON "video_nodes"("provider_upload_id");
CREATE UNIQUE INDEX "video_nodes_provider_asset_id_key" ON "video_nodes"("provider_asset_id");
