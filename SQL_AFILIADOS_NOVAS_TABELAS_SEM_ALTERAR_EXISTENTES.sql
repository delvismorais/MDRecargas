-- SQL aditivo para o sistema de afiliados da MD Recargas
--
-- Objetivo:
--   Criar somente as tabelas novas usadas pelo sistema de afiliados.
--
-- Garantias deste arquivo:
--   * Não contém ALTER TABLE.
--   * Não contém DROP TABLE, TRUNCATE, DELETE ou UPDATE.
--   * Se uma tabela já existir, CREATE TABLE IF NOT EXISTS não a recria nem a modifica.
--   * Índices das tabelas novas são declarados dentro do CREATE TABLE.
--   * Dependências em users e orders são apenas verificadas no final; elas não são alteradas.
--
-- Execute este arquivo conectado ao banco correto. Confirme o resultado da primeira
-- consulta antes de prosseguir em produção.

SELECT DATABASE() AS database_selected;

-- ============================================================
-- 1. Comissões de afiliados
-- ============================================================
CREATE TABLE IF NOT EXISTS `affiliateCommissions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `affiliateId` int NOT NULL,
  `orderId` int NOT NULL,
  `amount` int NOT NULL,
  `status` enum('pending','valid','cancelled') NOT NULL DEFAULT 'pending',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `affiliateCommissions_order_unique` (`orderId`),
  KEY `affiliateCommissions_affiliate_status_idx` (`affiliateId`, `status`)
) ENGINE=InnoDB;

-- ============================================================
-- 2. Saques de afiliados
-- ============================================================
CREATE TABLE IF NOT EXISTS `affiliateWithdrawals` (
  `id` int NOT NULL AUTO_INCREMENT,
  `affiliateId` int NOT NULL,
  `amount` int NOT NULL,
  `status` enum('pending','completed','rejected') NOT NULL DEFAULT 'pending',
  `paymentMethod` varchar(100) NOT NULL,
  `paymentDetails` text NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB;

-- ============================================================
-- 3. Diagnóstico das tabelas criadas ou já existentes
-- ============================================================
SELECT
  TABLE_NAME,
  ENGINE,
  TABLE_COLLATION,
  TABLE_ROWS
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('affiliateCommissions', 'affiliateWithdrawals')
ORDER BY TABLE_NAME;

SELECT
  TABLE_NAME,
  COLUMN_NAME,
  COLUMN_TYPE,
  IS_NULLABLE,
  COLUMN_DEFAULT,
  EXTRA
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('affiliateCommissions', 'affiliateWithdrawals')
ORDER BY TABLE_NAME, ORDINAL_POSITION;

SELECT
  TABLE_NAME,
  INDEX_NAME,
  NON_UNIQUE,
  SEQ_IN_INDEX,
  COLUMN_NAME
FROM INFORMATION_SCHEMA.STATISTICS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('affiliateCommissions', 'affiliateWithdrawals')
ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX;

-- ============================================================
-- 4. Diagnóstico de duplicidade de comissão por pedido
-- ============================================================
-- Se esta consulta retornar linhas, já existem múltiplas comissões para o mesmo
-- pedido. Este arquivo não corrige nem apaga duplicados.
SELECT
  `orderId`,
  COUNT(*) AS duplicate_count
FROM `affiliateCommissions`
GROUP BY `orderId`
HAVING COUNT(*) > 1;

-- ============================================================
-- 5. Verificação das dependências existentes, sem alterações
-- ============================================================
-- As funções atuais também podem depender destas colunas em tabelas antigas.
-- Este bloco apenas informa se elas estão presentes; não cria nem altera colunas.
SELECT
  required.TABLE_NAME,
  required.COLUMN_NAME,
  CASE
    WHEN columns_found.COLUMN_NAME IS NULL THEN 'MISSING'
    ELSE 'PRESENT'
  END AS status
FROM (
  SELECT 'users' AS TABLE_NAME, 'affiliateCode' AS COLUMN_NAME
  UNION ALL SELECT 'users', 'affiliateBalance'
  UNION ALL SELECT 'orders', 'affiliateCode'
  UNION ALL SELECT 'orders', 'pointsUsed'
  UNION ALL SELECT 'orders', 'affiliateBalanceUsed'
  UNION ALL SELECT 'orders', 'pointsAwarded'
  UNION ALL SELECT 'orders', 'benefitsReverted'
) AS required
LEFT JOIN INFORMATION_SCHEMA.COLUMNS AS columns_found
  ON columns_found.TABLE_SCHEMA = DATABASE()
 AND columns_found.TABLE_NAME = required.TABLE_NAME
 AND columns_found.COLUMN_NAME = required.COLUMN_NAME
ORDER BY required.TABLE_NAME, required.COLUMN_NAME;

-- Fim do script. Nenhuma tabela existente foi alterada por este arquivo.
