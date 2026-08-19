-- MD Recargas — identidade de criadores e notificações editoriais
-- Seguro para execução repetida. Não remove, apaga nem altera dados existentes.

SET @db_name = DATABASE();

SET @has_creator_name = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'users' AND COLUMN_NAME = 'creatorName'
);
SET @sql = IF(@has_creator_name = 0,
  'ALTER TABLE `users` ADD COLUMN `creatorName` VARCHAR(120) NULL',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_creator_avatar = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'users' AND COLUMN_NAME = 'creatorAvatarUrl'
);
SET @sql = IF(@has_creator_avatar = 0,
  'ALTER TABLE `users` ADD COLUMN `creatorAvatarUrl` TEXT NULL',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_author_user = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'blogPosts' AND COLUMN_NAME = 'authorUserId'
);
SET @sql = IF(@has_author_user = 0,
  'ALTER TABLE `blogPosts` ADD COLUMN `authorUserId` INT NULL',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_author_email = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'blogPosts' AND COLUMN_NAME = 'authorEmail'
);
SET @sql = IF(@has_author_email = 0,
  'ALTER TABLE `blogPosts` ADD COLUMN `authorEmail` VARCHAR(320) NULL',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Índices opcionais e idempotentes via verificação de INFORMATION_SCHEMA.
SET @has_author_user_idx = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'blogPosts' AND INDEX_NAME = 'blogPosts_author_user_idx'
);
SET @sql = IF(@has_author_user_idx = 0,
  'CREATE INDEX `blogPosts_author_user_idx` ON `blogPosts` (`authorUserId`)',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Não há DROP, DELETE, TRUNCATE ou substituição de dados nesta migração.
