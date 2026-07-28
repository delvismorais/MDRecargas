-- ============================================
-- MIGRAÇÃO: Adicionar campo isDynamic à tabela products
-- ============================================
-- Execute este script no banco de dados de produção
-- ANTES de fazer deploy das novas alterações do código.
--
-- Etapa 2: Suporte a Produtos Dinâmicos (com Variantes)
-- Data: Julho 2026
-- ============================================

-- Adicionar coluna isDynamic à tabela products (se ainda não existir)
SET @dbname = DATABASE();
SET @tablename = 'products';
SET @columnname = 'isDynamic';
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = @dbname
    AND TABLE_NAME = @tablename
    AND COLUMN_NAME = @columnname
  ) > 0,
  'SELECT 1 -- coluna isDynamic já existe, nada a fazer',
  'ALTER TABLE `products` ADD COLUMN `isDynamic` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT ''1 = produto dinâmico, preço vem das variantes'' AFTER `videoUrl`'
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- Verificação
SELECT 
  COLUMN_NAME, 
  COLUMN_TYPE, 
  COLUMN_DEFAULT, 
  IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'products'
  AND COLUMN_NAME = 'isDynamic';
