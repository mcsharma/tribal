-- Node/Edge naming: tables that generate their own ID are nodes (x_nodes),
-- tables that connect nodes are edges (x_edges). Renames only — no data
-- changes. Constraint and index names are renamed to what Prisma derives
-- from the new table names, so the schema has no drift.

-- ─── Tables

ALTER TABLE "users" RENAME TO "user_nodes";
ALTER TABLE "sessions" RENAME TO "session_nodes";
ALTER TABLE "accounts" RENAME TO "account_nodes";
ALTER TABLE "verifications" RENAME TO "verification_nodes";
ALTER TABLE "circles" RENAME TO "circle_nodes";
ALTER TABLE "circle_members" RENAME TO "circle_member_edges";
ALTER TABLE "feedback_targets" RENAME TO "feedback_target_nodes";
ALTER TABLE "posts" RENAME TO "post_nodes";
ALTER TABLE "media" RENAME TO "media_nodes";
ALTER TABLE "post_media" RENAME TO "post_media_edges";
ALTER TABLE "reactions" RENAME TO "reaction_edges";
ALTER TABLE "comments" RENAME TO "comment_nodes";

-- ─── Constraints

ALTER TABLE "account_nodes" RENAME CONSTRAINT "accounts_pkey" TO "account_nodes_pkey";
ALTER TABLE "account_nodes" RENAME CONSTRAINT "accounts_user_id_fkey" TO "account_nodes_user_id_fkey";
ALTER TABLE "circle_member_edges" RENAME CONSTRAINT "circle_members_added_by_id_fkey" TO "circle_member_edges_added_by_id_fkey";
ALTER TABLE "circle_member_edges" RENAME CONSTRAINT "circle_members_circle_id_fkey" TO "circle_member_edges_circle_id_fkey";
ALTER TABLE "circle_member_edges" RENAME CONSTRAINT "circle_members_pkey" TO "circle_member_edges_pkey";
ALTER TABLE "circle_member_edges" RENAME CONSTRAINT "circle_members_user_id_fkey" TO "circle_member_edges_user_id_fkey";
ALTER TABLE "circle_nodes" RENAME CONSTRAINT "circles_created_by_id_fkey" TO "circle_nodes_created_by_id_fkey";
ALTER TABLE "circle_nodes" RENAME CONSTRAINT "circles_pkey" TO "circle_nodes_pkey";
ALTER TABLE "comment_nodes" RENAME CONSTRAINT "comments_author_id_fkey" TO "comment_nodes_author_id_fkey";
ALTER TABLE "comment_nodes" RENAME CONSTRAINT "comments_parent_target_id_fkey" TO "comment_nodes_parent_target_id_fkey";
ALTER TABLE "comment_nodes" RENAME CONSTRAINT "comments_pkey" TO "comment_nodes_pkey";
ALTER TABLE "comment_nodes" RENAME CONSTRAINT "comments_target_id_fkey" TO "comment_nodes_target_id_fkey";
ALTER TABLE "feedback_target_nodes" RENAME CONSTRAINT "feedback_targets_circle_id_fkey" TO "feedback_target_nodes_circle_id_fkey";
ALTER TABLE "feedback_target_nodes" RENAME CONSTRAINT "feedback_targets_pkey" TO "feedback_target_nodes_pkey";
ALTER TABLE "media_nodes" RENAME CONSTRAINT "media_pkey" TO "media_nodes_pkey";
ALTER TABLE "media_nodes" RENAME CONSTRAINT "media_uploader_id_fkey" TO "media_nodes_uploader_id_fkey";
ALTER TABLE "post_media_edges" RENAME CONSTRAINT "post_media_media_id_fkey" TO "post_media_edges_media_id_fkey";
ALTER TABLE "post_media_edges" RENAME CONSTRAINT "post_media_pkey" TO "post_media_edges_pkey";
ALTER TABLE "post_media_edges" RENAME CONSTRAINT "post_media_post_id_fkey" TO "post_media_edges_post_id_fkey";
ALTER TABLE "post_nodes" RENAME CONSTRAINT "posts_author_id_fkey" TO "post_nodes_author_id_fkey";
ALTER TABLE "post_nodes" RENAME CONSTRAINT "posts_circle_id_fkey" TO "post_nodes_circle_id_fkey";
ALTER TABLE "post_nodes" RENAME CONSTRAINT "posts_pkey" TO "post_nodes_pkey";
ALTER TABLE "post_nodes" RENAME CONSTRAINT "posts_target_id_fkey" TO "post_nodes_target_id_fkey";
ALTER TABLE "reaction_edges" RENAME CONSTRAINT "reactions_pkey" TO "reaction_edges_pkey";
ALTER TABLE "reaction_edges" RENAME CONSTRAINT "reactions_target_id_fkey" TO "reaction_edges_target_id_fkey";
ALTER TABLE "reaction_edges" RENAME CONSTRAINT "reactions_user_id_fkey" TO "reaction_edges_user_id_fkey";
ALTER TABLE "session_nodes" RENAME CONSTRAINT "sessions_pkey" TO "session_nodes_pkey";
ALTER TABLE "session_nodes" RENAME CONSTRAINT "sessions_user_id_fkey" TO "session_nodes_user_id_fkey";
ALTER TABLE "user_nodes" RENAME CONSTRAINT "users_pkey" TO "user_nodes_pkey";
ALTER TABLE "verification_nodes" RENAME CONSTRAINT "verifications_pkey" TO "verification_nodes_pkey";

-- ─── Indexes

ALTER INDEX "accounts_user_id_idx" RENAME TO "account_nodes_user_id_idx";
ALTER INDEX "circle_members_user_id_idx" RENAME TO "circle_member_edges_user_id_idx";
ALTER INDEX "comments_author_id_idx" RENAME TO "comment_nodes_author_id_idx";
ALTER INDEX "comments_parent_target_id_id_idx" RENAME TO "comment_nodes_parent_target_id_id_idx";
ALTER INDEX "comments_target_id_key" RENAME TO "comment_nodes_target_id_key";
ALTER INDEX "media_storage_key_key" RENAME TO "media_nodes_storage_key_key";
ALTER INDEX "media_uploader_id_idx" RENAME TO "media_nodes_uploader_id_idx";
ALTER INDEX "post_media_media_id_key" RENAME TO "post_media_edges_media_id_key";
ALTER INDEX "post_media_post_id_position_key" RENAME TO "post_media_edges_post_id_position_key";
ALTER INDEX "posts_author_id_id_idx" RENAME TO "post_nodes_author_id_id_idx";
ALTER INDEX "posts_circle_id_id_idx" RENAME TO "post_nodes_circle_id_id_idx";
ALTER INDEX "posts_target_id_key" RENAME TO "post_nodes_target_id_key";
ALTER INDEX "reactions_user_id_idx" RENAME TO "reaction_edges_user_id_idx";
ALTER INDEX "sessions_token_key" RENAME TO "session_nodes_token_key";
ALTER INDEX "sessions_user_id_idx" RENAME TO "session_nodes_user_id_idx";
ALTER INDEX "users_email_key" RENAME TO "user_nodes_email_key";
ALTER INDEX "users_username_key" RENAME TO "user_nodes_username_key";
ALTER INDEX "verifications_identifier_idx" RENAME TO "verification_nodes_identifier_idx";

-- ─── Trigger functions
-- Their bodies name tables, so they're recreated against the new names (and
-- renamed to match), then the triggers are re-pointed and the old functions
-- dropped.

CREATE FUNCTION feedback_target_nodes_sync_reaction_count() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE feedback_target_nodes SET reaction_count = reaction_count + 1 WHERE id = NEW.target_id;
  ELSE
    UPDATE feedback_target_nodes SET reaction_count = reaction_count - 1 WHERE id = OLD.target_id;
  END IF;
  RETURN NULL;
END;
$$;

CREATE FUNCTION feedback_target_nodes_sync_comment_count() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE feedback_target_nodes SET comment_count = comment_count + 1 WHERE id = NEW.parent_target_id;
  ELSE
    UPDATE feedback_target_nodes SET comment_count = comment_count - 1 WHERE id = OLD.parent_target_id;
  END IF;
  RETURN NULL;
END;
$$;

-- Deleting an owner (post, comment, …) deletes its feedback target, which
-- cascades to the target's reactions and the comments left on it. Attach it
-- to every table that owns a target.
CREATE FUNCTION feedback_target_nodes_delete_owned() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM feedback_target_nodes WHERE id = OLD.target_id;
  RETURN NULL;
END;
$$;

DROP TRIGGER reactions_sync_count ON reaction_edges;
CREATE TRIGGER reaction_edges_sync_count
AFTER INSERT OR DELETE ON reaction_edges
FOR EACH ROW EXECUTE FUNCTION feedback_target_nodes_sync_reaction_count();

DROP TRIGGER comments_sync_count ON comment_nodes;
CREATE TRIGGER comment_nodes_sync_count
AFTER INSERT OR DELETE ON comment_nodes
FOR EACH ROW EXECUTE FUNCTION feedback_target_nodes_sync_comment_count();

DROP TRIGGER posts_delete_target ON post_nodes;
CREATE TRIGGER post_nodes_delete_target
AFTER DELETE ON post_nodes
FOR EACH ROW EXECUTE FUNCTION feedback_target_nodes_delete_owned();

DROP TRIGGER comments_delete_target ON comment_nodes;
CREATE TRIGGER comment_nodes_delete_target
AFTER DELETE ON comment_nodes
FOR EACH ROW EXECUTE FUNCTION feedback_target_nodes_delete_owned();

DROP FUNCTION feedback_targets_sync_reaction_count();
DROP FUNCTION feedback_targets_sync_comment_count();
DROP FUNCTION feedback_targets_delete_owned();
