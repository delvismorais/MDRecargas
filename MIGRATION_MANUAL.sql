-- ============================================
-- MIGRAÇÃO MANUAL - Morásio Digital
-- ============================================
-- Execute este script no seu banco de dados de produção
-- para adicionar suporte a produtos físicos.
--
-- IMPORTANTE: Execute este script ANTES de fazer deploy
-- das novas alterações do código.
--
-- Data: Dezembro 2025
-- ============================================

-- ============================================
-- 1. ADICIONAR CAMPOS À TABELA PRODUCTS
-- ============================================

-- Verificar se a coluna categoryType já existe
SET @dbname = DATABASE();
SET @tablename = 'products';
SET @columnname = 'categoryType';
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = @dbname
    AND TABLE_NAME = @tablename
    AND COLUMN_NAME = @columnname
  ) > 0,
  'SELECT 1',
  'ALTER TABLE `products` ADD COLUMN `categoryType` ENUM(''digital'', ''physical'') NOT NULL DEFAULT ''digital'''
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- Adicionar productSubtype
SET @columnname = 'productSubtype';
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = @dbname
    AND TABLE_NAME = @tablename
    AND COLUMN_NAME = @columnname
  ) > 0,
  'SELECT 1',
  'ALTER TABLE `products` ADD COLUMN `productSubtype` ENUM(''physical'', ''digital_game'', ''digital_other'') NOT NULL DEFAULT ''digital_game'''
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- Adicionar subCategory
SET @columnname = 'subCategory';
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = @dbname
    AND TABLE_NAME = @tablename
    AND COLUMN_NAME = @columnname
  ) > 0,
  'SELECT 1',
  'ALTER TABLE `products` ADD COLUMN `subCategory` VARCHAR(100)'
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- Adicionar shippingCost
SET @columnname = 'shippingCost';
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = @dbname
    AND TABLE_NAME = @tablename
    AND COLUMN_NAME = @columnname
  ) > 0,
  'SELECT 1',
  'ALTER TABLE `products` ADD COLUMN `shippingCost` INT NOT NULL DEFAULT 0'
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- Adicionar additionalImages
SET @columnname = 'additionalImages';
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = @dbname
    AND TABLE_NAME = @tablename
    AND COLUMN_NAME = @columnname
  ) > 0,
  'SELECT 1',
  'ALTER TABLE `products` ADD COLUMN `additionalImages` JSON'
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- Adicionar videoUrl
SET @columnname = 'videoUrl';
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = @dbname
    AND TABLE_NAME = @tablename
    AND COLUMN_NAME = @columnname
  ) > 0,
  'SELECT 1',
  'ALTER TABLE `products` ADD COLUMN `videoUrl` TEXT'
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- ============================================
-- 2. ADICIONAR CAMPOS À TABELA ORDERS
-- ============================================

SET @tablename = 'orders';

-- Adicionar shippingCost
SET @columnname = 'shippingCost';
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = @dbname
    AND TABLE_NAME = @tablename
    AND COLUMN_NAME = @columnname
  ) > 0,
  'SELECT 1',
  'ALTER TABLE `orders` ADD COLUMN `shippingCost` INT NOT NULL DEFAULT 0'
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- Adicionar deliveryDate
SET @columnname = 'deliveryDate';
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = @dbname
    AND TABLE_NAME = @tablename
    AND COLUMN_NAME = @columnname
  ) > 0,
  'SELECT 1',
  'ALTER TABLE `orders` ADD COLUMN `deliveryDate` DATE'
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- ============================================
-- 3. VERIFICAÇÃO FINAL
-- ============================================

-- Verificar se todas as colunas foram adicionadas corretamente
SELECT 
  'products' as tabela,
  COLUMN_NAME as coluna,
  COLUMN_TYPE as tipo,
  IS_NULLABLE as nullable,
  COLUMN_DEFAULT as padrao
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
AND TABLE_NAME = 'products'
AND COLUMN_NAME IN ('categoryType', 'productSubtype', 'subCategory', 'shippingCost', 'additionalImages', 'videoUrl')
UNION ALL
SELECT 
  'orders' as tabela,
  COLUMN_NAME as coluna,
  COLUMN_TYPE as tipo,
  IS_NULLABLE as nullable,
  COLUMN_DEFAULT as padrao
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
AND TABLE_NAME = 'orders'
AND COLUMN_NAME IN ('shippingCost', 'deliveryDate');

-- ============================================
-- FIM DA MIGRAÇÃO
-- ============================================
-- Se você vir os resultados da verificação acima,
-- a migração foi executada com sucesso!
-- ============================================
