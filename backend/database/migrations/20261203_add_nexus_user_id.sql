-- Run once against the existing ForgeFlow database before deploying the Nexus Gate auth integration.
-- Existing local users and all user-owned project rows are preserved.
ALTER TABLE users
  ADD COLUMN nexus_user_id BIGINT UNSIGNED NULL AFTER id,
  ADD UNIQUE KEY uq_users_nexus_user_id (nexus_user_id);
