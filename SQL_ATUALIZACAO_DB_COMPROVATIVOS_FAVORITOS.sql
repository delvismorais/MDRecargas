-- ============================================================================
-- MD RECARGAS — ATUALIZAÇÃO DE BANCO DE DADOS
-- Pagamento pós-pedido, comprovativos e favoritos
-- Compatível com MySQL 8+ e TiDB.
--
-- IMPORTANTE: execute este arquivo uma única vez no banco apontado por
-- DATABASE_URL do Render. Ele NÃO apaga pedidos, produtos ou clientes.
-- ============================================================================

SET @md_database = DATABASE();
SELECT CONCAT('Base selecionada: ', @md_database) AS diagnostico;

-- ---------------------------------------------------------------------------
-- 1. FAVORITOS DE PRODUTOS
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `productFavorites` (
  `id` int AUTO_INCREMENT NOT NULL,
  `userId` int NOT NULL,
  `productId` int NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `productFavorites_user_product_unique` (`userId`, `productId`),
  KEY `productFavorites_userId_idx` (`userId`),
  KEY `productFavorites_productId_idx` (`productId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 2. CAMPOS NOVOS NO PEDIDO
-- A abordagem com INFORMATION_SCHEMA é idempotente: se a coluna já existir,
-- o respectivo comando vira SELECT e não modifica dados.
-- ---------------------------------------------------------------------------

-- Referência curta a incluir na descrição do pagamento.
SET @column_exists = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'paymentReference'
);
SET @statement = IF(
  @column_exists = 0,
  'ALTER TABLE `orders` ADD COLUMN `paymentReference` varchar(12) NULL',
  'SELECT ''paymentReference já existe'' AS diagnostico'
);
PREPARE md_statement FROM @statement;
EXECUTE md_statement;
DEALLOCATE PREPARE md_statement;

-- Nome original do arquivo enviado como comprovativo.
SET @column_exists = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'proofFileName'
);
SET @statement = IF(
  @column_exists = 0,
  'ALTER TABLE `orders` ADD COLUMN `proofFileName` varchar(255) NULL',
  'SELECT ''proofFileName já existe'' AS diagnostico'
);
PREPARE md_statement FROM @statement;
EXECUTE md_statement;
DEALLOCATE PREPARE md_statement;

-- Tipo MIME para identificar imagem ou PDF no painel administrativo.
SET @column_exists = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'proofMimeType'
);
SET @statement = IF(
  @column_exists = 0,
  'ALTER TABLE `orders` ADD COLUMN `proofMimeType` varchar(100) NULL',
  'SELECT ''proofMimeType já existe'' AS diagnostico'
);
PREPARE md_statement FROM @statement;
EXECUTE md_statement;
DEALLOCATE PREPARE md_statement;

-- Momento em que o comprovativo foi recebido.
SET @column_exists = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @md_database AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'proofUploadedAt'
);
SET @statement = IF(
  @column_exists = 0,
  'ALTER TABLE `orders` ADD COLUMN `proofUploadedAt` timestamp NULL DEFAULT NULL',
  'SELECT ''proofUploadedAt já existe'' AS diagnostico'
);
PREPARE md_statement FROM @statement;
EXECUTE md_statement;
DEALLOCATE PREPARE md_statement;

-- ---------------------------------------------------------------------------
-- 3. ÍNDICE ÚNICO DA REFERÊNCIA DE PAGAMENTO
-- Múltiplos valores NULL são permitidos. Strings vazias antigas são normalizadas
-- para NULL antes de criar o índice.
-- ---------------------------------------------------------------------------
UPDATE `orders`
SET `paymentReference` = NULL
WHERE `paymentReference` = '';

SET @index_exists = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = @md_database
    AND TABLE_NAME = 'orders'
    AND INDEX_NAME = 'orders_payment_reference_unique'
);
SET @duplicate_references = (
  SELECT COUNT(*) FROM (
    SELECT `paymentReference`
    FROM `orders`
    WHERE `paymentReference` IS NOT NULL
    GROUP BY `paymentReference`
    HAVING COUNT(*) > 1
  ) AS duplicate_values
);
SET @statement = IF(
  @index_exists = 0 AND @duplicate_references = 0,
  'CREATE UNIQUE INDEX `orders_payment_reference_unique` ON `orders` (`paymentReference`)',
  'SELECT ''Índice já existe ou há referências duplicadas; verifique o diagnóstico final'' AS diagnostico'
);
PREPARE md_statement FROM @statement;
EXECUTE md_statement;
DEALLOCATE PREPARE md_statement;

-- ---------------------------------------------------------------------------
-- 4. VERIFICAÇÃO FINAL
-- ---------------------------------------------------------------------------
SELECT
  c.COLUMN_NAME,
  c.COLUMN_TYPE,
  c.IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS c
WHERE c.TABLE_SCHEMA = @md_database
  AND c.TABLE_NAME = 'orders'
  AND c.COLUMN_NAME IN ('paymentReference', 'proofUrl', 'proofFileKey', 'proofFileName', 'proofMimeType', 'proofUploadedAt')
ORDER BY c.ORDINAL_POSITION;

SELECT
  TABLE_NAME,
  INDEX_NAME,
  NON_UNIQUE,
  COLUMN_NAME
FROM INFORMATION_SCHEMA.STATISTICS
WHERE TABLE_SCHEMA = @md_database
  AND (
    (TABLE_NAME = 'orders' AND INDEX_NAME = 'orders_payment_reference_unique')
    OR TABLE_NAME = 'productFavorites'
  )
ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX;

SELECT
  @duplicate_references AS referencias_duplicadas_encontradas,
  CASE
    WHEN @duplicate_references = 0 THEN 'Migração concluída. O índice de referência pode ser usado.'
    ELSE 'Existem referências duplicadas preenchidas; corrija-as antes de criar o índice único.'
  END AS resultado;
