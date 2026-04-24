-- Migração de correção crítica para sincronizar o banco de dados com o esquema Drizzle atual
-- Esta migração adiciona colunas faltantes que estão causando erros de CRUD no Admin

-- 1. Atualizar tabela de PRODUTOS com novos campos de mídia e frete
ALTER TABLE `products` 
ADD COLUMN IF NOT EXISTS `categoryType` enum('digital','physical') NOT NULL DEFAULT 'digital' AFTER `bonus`,
ADD COLUMN IF NOT EXISTS `productSubtype` enum('physical','digital_game','digital_other') NOT NULL DEFAULT 'digital_game' AFTER `categoryType`,
ADD COLUMN IF NOT EXISTS `subCategory` varchar(100) AFTER `productSubtype`,
ADD COLUMN IF NOT EXISTS `shippingCost` int NOT NULL DEFAULT 0 AFTER `subCategory`,
ADD COLUMN IF NOT EXISTS `additionalImages` json AFTER `shippingCost`,
ADD COLUMN IF NOT EXISTS `videoUrl` text AFTER `additionalImages`;

-- 2. Garantir que a tabela CATEGORIES tenha o campo showOnHome
ALTER TABLE `categories` 
ADD COLUMN IF NOT EXISTS `showOnHome` int unsigned NOT NULL DEFAULT 1 AFTER `isActive`;

-- 3. Corrigir tabela de PEDIDOS (ORDERS) - Adicionar campos de frete e entrega faltantes
ALTER TABLE `orders`
ADD COLUMN IF NOT EXISTS `shippingCost` int NOT NULL DEFAULT 0 AFTER `affiliateCode`,
ADD COLUMN IF NOT EXISTS `deliveryDate` date AFTER `shippingCost`;

-- 4. Corrigir a tabela orderItems para garantir a coluna 'status'
-- Primeiro, se existir 'itemStatus', vamos renomear para 'status' para casar com o schema.ts corrigido
SET @dbname = DATABASE();
SET @tablename = 'orderItems';
SET @oldcolumn = 'itemStatus';
SET @newcolumn = 'status';

SET @existsOld = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @dbname AND TABLE_NAME = @tablename AND COLUMN_NAME = @oldcolumn);
SET @existsNew = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @dbname AND TABLE_NAME = @tablename AND COLUMN_NAME = @newcolumn);

SET @renameStmt = IF(@existsOld > 0 AND @existsNew = 0, 
    'ALTER TABLE `orderItems` CHANGE `itemStatus` `status` enum(\'pending\',\'processing\',\'completed\',\'cancelled\') NOT NULL DEFAULT \'pending\'', 
    'SELECT 1');

PREPARE stmt FROM @renameStmt;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Fallback: garantir que a coluna 'status' existe
ALTER TABLE `orderItems` ADD COLUMN IF NOT EXISTS `status` enum('pending','processing','completed','cancelled') NOT NULL DEFAULT 'pending' AFTER `playerNickname`;

-- 5. Adicionar campos de afiliados à tabela USERS se faltarem
ALTER TABLE `users`
ADD COLUMN IF NOT EXISTS `affiliateCode` varchar(50) AFTER `points`,
ADD COLUMN IF NOT EXISTS `affiliateBalance` int NOT NULL DEFAULT 0 AFTER `affiliateCode`;

-- 6. Adicionar campo de resumo (excerpt) à tabela blogPosts se faltar
ALTER TABLE `blogPosts`
ADD COLUMN IF NOT EXISTS `excerpt` text AFTER `content`;
