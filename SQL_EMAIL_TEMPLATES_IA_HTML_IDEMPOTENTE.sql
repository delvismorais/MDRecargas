-- MD Recargas — campos para templates HTML gerados por IA
-- Não destrutivo e idempotente. Executar no banco de produção antes do deploy.

SET @db_name = DATABASE();

SET @has_prompt_template = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db_name
    AND TABLE_NAME = 'emailTemplates'
    AND COLUMN_NAME = 'promptTemplate'
);
SET @sql_prompt_template = IF(
  @has_prompt_template = 0,
  'ALTER TABLE `emailTemplates` ADD COLUMN `promptTemplate` TEXT NULL AFTER `ctaLabel`',
  'SELECT 1'
);
PREPARE stmt_prompt_template FROM @sql_prompt_template;
EXECUTE stmt_prompt_template;
DEALLOCATE PREPARE stmt_prompt_template;

SET @has_html_template = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db_name
    AND TABLE_NAME = 'emailTemplates'
    AND COLUMN_NAME = 'htmlTemplate'
);
SET @sql_html_template = IF(
  @has_html_template = 0,
  'ALTER TABLE `emailTemplates` ADD COLUMN `htmlTemplate` TEXT NULL AFTER `promptTemplate`',
  'SELECT 1'
);
PREPARE stmt_html_template FROM @sql_html_template;
EXECUTE stmt_html_template;
DEALLOCATE PREPARE stmt_html_template;

-- Não há DROP, DELETE, TRUNCATE ou substituição de templates existentes.
-- Os novos campos são opcionais para manter compatibilidade com registros antigos.
