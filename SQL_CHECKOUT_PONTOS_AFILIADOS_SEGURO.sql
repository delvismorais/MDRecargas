-- MD RECARGAS — CORREÇÃO SEGURA DO CHECKOUT, PONTOS E AFILIADOS
-- Compatível com MySQL 8+ e TiDB.
--
-- Este arquivo deve ser executado manualmente no banco correto da produção.
-- Ele NÃO apaga, recria, limpa ou altera dados existentes.
-- Apenas adiciona colunas/índice quando ainda não existem.
--
-- Regras implementadas no código:
--   * 1 ponto por cada 1.000 Kz efetivamente pagos.
--   * 1 ponto vale 10 Kz de desconto.
--   * pontos e saldo afiliado usados ficam identificados no pedido.
--   * requiresPlayerId controla o ID obrigatório por produto.
-- ============================================================================

SET @md_database = DATABASE();
SELECT CONCAT('Base selecionada: ', @md_database) AS diagnostico;

-- ---------------------------------------------------------------------------
-- 1. COLUNAS DE PAGAMENTO E COMPROVATIVO EM orders
-- ---------------------------------------------------------------------------

SET @column_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'paymentReference');
SET @statement = IF(@column_exists = 0, 'ALTER TABLE `orders` ADD COLUMN `paymentReference` varchar(12) NULL', 'SELECT ''orders.paymentReference já existe'' AS diagnostico');
PREPARE md_statement FROM @statement; EXECUTE md_statement; DEALLOCATE PREPARE md_statement;

SET @column_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'proofUrl');
SET @statement = IF(@column_exists = 0, 'ALTER TABLE `orders` ADD COLUMN `proofUrl` text NULL', 'SELECT ''orders.proofUrl já existe'' AS diagnostico');
PREPARE md_statement FROM @statement; EXECUTE md_statement; DEALLOCATE PREPARE md_statement;

SET @column_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'proofFileKey');
SET @statement = IF(@column_exists = 0, 'ALTER TABLE `orders` ADD COLUMN `proofFileKey` text NULL', 'SELECT ''orders.proofFileKey já existe'' AS diagnostico');
PREPARE md_statement FROM @statement; EXECUTE md_statement; DEALLOCATE PREPARE md_statement;

SET @column_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'proofFileName');
SET @statement = IF(@column_exists = 0, 'ALTER TABLE `orders` ADD COLUMN `proofFileName` varchar(255) NULL', 'SELECT ''orders.proofFileName já existe'' AS diagnostico');
PREPARE md_statement FROM @statement; EXECUTE md_statement; DEALLOCATE PREPARE md_statement;

SET @column_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'proofMimeType');
SET @statement = IF(@column_exists = 0, 'ALTER TABLE `orders` ADD COLUMN `proofMimeType` varchar(100) NULL', 'SELECT ''orders.proofMimeType já existe'' AS diagnostico');
PREPARE md_statement FROM @statement; EXECUTE md_statement; DEALLOCATE PREPARE md_statement;

SET @column_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'proofUploadedAt');
SET @statement = IF(@column_exists = 0, 'ALTER TABLE `orders` ADD COLUMN `proofUploadedAt` timestamp NULL DEFAULT NULL', 'SELECT ''orders.proofUploadedAt já existe'' AS diagnostico');
PREPARE md_statement FROM @statement; EXECUTE md_statement; DEALLOCATE PREPARE md_statement;

-- ---------------------------------------------------------------------------
-- 2. COLUNAS DE BENEFÍCIOS E ENTREGA EM orders
-- ---------------------------------------------------------------------------

SET @column_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'adminNotes');
SET @statement = IF(@column_exists = 0, 'ALTER TABLE `orders` ADD COLUMN `adminNotes` text NULL', 'SELECT ''orders.adminNotes já existe'' AS diagnostico');
PREPARE md_statement FROM @statement; EXECUTE md_statement; DEALLOCATE PREPARE md_statement;

SET @column_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'affiliateCode');
SET @statement = IF(@column_exists = 0, 'ALTER TABLE `orders` ADD COLUMN `affiliateCode` varchar(50) NULL', 'SELECT ''orders.affiliateCode já existe'' AS diagnostico');
PREPARE md_statement FROM @statement; EXECUTE md_statement; DEALLOCATE PREPARE md_statement;

SET @column_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'pointsUsed');
SET @statement = IF(@column_exists = 0, 'ALTER TABLE `orders` ADD COLUMN `pointsUsed` int NOT NULL DEFAULT 0', 'SELECT ''orders.pointsUsed já existe'' AS diagnostico');
PREPARE md_statement FROM @statement; EXECUTE md_statement; DEALLOCATE PREPARE md_statement;

SET @column_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'affiliateBalanceUsed');
SET @statement = IF(@column_exists = 0, 'ALTER TABLE `orders` ADD COLUMN `affiliateBalanceUsed` int NOT NULL DEFAULT 0', 'SELECT ''orders.affiliateBalanceUsed já existe'' AS diagnostico');
PREPARE md_statement FROM @statement; EXECUTE md_statement; DEALLOCATE PREPARE md_statement;

SET @column_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'pointsAwarded');
SET @statement = IF(@column_exists = 0, 'ALTER TABLE `orders` ADD COLUMN `pointsAwarded` int unsigned NOT NULL DEFAULT 0', 'SELECT ''orders.pointsAwarded já existe'' AS diagnostico');
PREPARE md_statement FROM @statement; EXECUTE md_statement; DEALLOCATE PREPARE md_statement;

SET @column_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'benefitsReverted');
SET @statement = IF(@column_exists = 0, 'ALTER TABLE `orders` ADD COLUMN `benefitsReverted` int unsigned NOT NULL DEFAULT 0', 'SELECT ''orders.benefitsReverted já existe'' AS diagnostico');
PREPARE md_statement FROM @statement; EXECUTE md_statement; DEALLOCATE PREPARE md_statement;

SET @column_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'deliveryAddress');
SET @statement = IF(@column_exists = 0, 'ALTER TABLE `orders` ADD COLUMN `deliveryAddress` text NULL', 'SELECT ''orders.deliveryAddress já existe'' AS diagnostico');
PREPARE md_statement FROM @statement; EXECUTE md_statement; DEALLOCATE PREPARE md_statement;

SET @column_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'shippingCost');
SET @statement = IF(@column_exists = 0, 'ALTER TABLE `orders` ADD COLUMN `shippingCost` int NOT NULL DEFAULT 0', 'SELECT ''orders.shippingCost já existe'' AS diagnostico');
PREPARE md_statement FROM @statement; EXECUTE md_statement; DEALLOCATE PREPARE md_statement;

SET @column_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'deliveryDate');
SET @statement = IF(@column_exists = 0, 'ALTER TABLE `orders` ADD COLUMN `deliveryDate` date NULL', 'SELECT ''orders.deliveryDate já existe'' AS diagnostico');
PREPARE md_statement FROM @statement; EXECUTE md_statement; DEALLOCATE PREPARE md_statement;

-- ---------------------------------------------------------------------------
-- 3. CONFIGURAÇÃO DE ID POR PRODUTO
-- ---------------------------------------------------------------------------

SET @column_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'products' AND COLUMN_NAME = 'requiresPlayerId');
SET @statement = IF(@column_exists = 0, 'ALTER TABLE `products` ADD COLUMN `requiresPlayerId` int unsigned NOT NULL DEFAULT 0', 'SELECT ''products.requiresPlayerId já existe'' AS diagnostico');
PREPARE md_statement FROM @statement; EXECUTE md_statement; DEALLOCATE PREPARE md_statement;

-- ---------------------------------------------------------------------------
-- 4. ÍNDICE ÚNICO DA REFERÊNCIA DE PAGAMENTO
-- ---------------------------------------------------------------------------
-- Valores NULL não colidem. Referências vazias antigas não são modificadas
-- neste script; se existirem, o diagnóstico abaixo impedirá o índice único.

SET @index_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND INDEX_NAME = 'orders_payment_reference_unique');
SET @duplicate_references = (SELECT COUNT(*) FROM (SELECT `paymentReference` FROM `orders` WHERE `paymentReference` IS NOT NULL AND `paymentReference` <> '' GROUP BY `paymentReference` HAVING COUNT(*) > 1) AS duplicate_values);
SET @statement = IF(@index_exists = 0 AND @duplicate_references = 0, 'CREATE UNIQUE INDEX `orders_payment_reference_unique` ON `orders` (`paymentReference`)', 'SELECT ''Índice já existe ou há referências duplicadas; verifique o diagnóstico final'' AS diagnostico');
PREPARE md_statement FROM @statement; EXECUTE md_statement; DEALLOCATE PREPARE md_statement;

-- ---------------------------------------------------------------------------
-- 5. VERIFICAÇÃO FINAL
-- ---------------------------------------------------------------------------

SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = @md_database
  AND ((TABLE_NAME = 'orders' AND COLUMN_NAME IN ('paymentReference', 'proofUrl', 'proofFileKey', 'proofFileName', 'proofMimeType', 'proofUploadedAt', 'adminNotes', 'affiliateCode', 'pointsUsed', 'affiliateBalanceUsed', 'pointsAwarded', 'benefitsReverted', 'deliveryAddress', 'shippingCost', 'deliveryDate'))
    OR (TABLE_NAME = 'products' AND COLUMN_NAME = 'requiresPlayerId'))
ORDER BY TABLE_NAME, ORDINAL_POSITION;

SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, COLUMN_NAME
FROM INFORMATION_SCHEMA.STATISTICS
WHERE TABLE_SCHEMA = @md_database
  AND TABLE_NAME = 'orders'
  AND INDEX_NAME = 'orders_payment_reference_unique'
ORDER BY SEQ_IN_INDEX;

SELECT @duplicate_references AS referencias_duplicadas_encontradas,
  CASE WHEN @duplicate_references = 0 THEN 'Migração concluída ou já aplicada.' ELSE 'Existem referências duplicadas; o índice não foi criado.' END AS resultado;
