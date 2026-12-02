-- Circle invites for people not on Tribal yet: one invite per person per
-- circle, and one link (its own secret and expiry) per email sent for it.

-- CreateTable
CREATE TABLE "circle_invite_nodes" (
    "id" BIGINT NOT NULL DEFAULT next_id(),
    "circle_id" BIGINT NOT NULL,
    "email" TEXT NOT NULL,
    "invited_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "accepted_at" TIMESTAMP(3),
    "accepted_by_id" TEXT,

    CONSTRAINT "circle_invite_nodes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "circle_invite_link_nodes" (
    "id" BIGINT NOT NULL DEFAULT next_id(),
    "invite_id" BIGINT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "sent_by_id" TEXT,
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "circle_invite_link_nodes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "circle_invite_nodes_circle_id_email_key" ON "circle_invite_nodes"("circle_id", "email");

-- CreateIndex
CREATE UNIQUE INDEX "circle_invite_link_nodes_token_hash_key" ON "circle_invite_link_nodes"("token_hash");

-- CreateIndex
CREATE INDEX "circle_invite_link_nodes_invite_id_idx" ON "circle_invite_link_nodes"("invite_id");

-- AddForeignKey
ALTER TABLE "circle_invite_nodes" ADD CONSTRAINT "circle_invite_nodes_circle_id_fkey" FOREIGN KEY ("circle_id") REFERENCES "circle_nodes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "circle_invite_nodes" ADD CONSTRAINT "circle_invite_nodes_invited_by_id_fkey" FOREIGN KEY ("invited_by_id") REFERENCES "user_nodes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "circle_invite_nodes" ADD CONSTRAINT "circle_invite_nodes_accepted_by_id_fkey" FOREIGN KEY ("accepted_by_id") REFERENCES "user_nodes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "circle_invite_link_nodes" ADD CONSTRAINT "circle_invite_link_nodes_invite_id_fkey" FOREIGN KEY ("invite_id") REFERENCES "circle_invite_nodes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "circle_invite_link_nodes" ADD CONSTRAINT "circle_invite_link_nodes_sent_by_id_fkey" FOREIGN KEY ("sent_by_id") REFERENCES "user_nodes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

