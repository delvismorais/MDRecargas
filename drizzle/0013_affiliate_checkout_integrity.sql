-- Integridade do checkout, pontos e atribuição de afiliados.
-- Não remove nem recria tabelas e pode ser executada mais de uma vez.

ALTER TABLE `orders`
  ADD COLUMN IF NOT EXISTS `pointsUsed` int NOT NULL DEFAULT 0 AFTER `affiliateCode`,
  ADD COLUMN IF NOT EXISTS `affiliateBalanceUsed` int NOT NULL DEFAULT 0 AFTER `pointsUsed`,
  ADD COLUMN IF NOT EXISTS `pointsAwarded` int unsigned NOT NULL DEFAULT 0 AFTER `affiliateBalanceUsed`,
  ADD COLUMN IF NOT EXISTS `benefitsReverted` int unsigned NOT NULL DEFAULT 0 AFTER `pointsAwarded`;

--> statement-breakpoint

SET @commissionOrderIndexExists = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'affiliateCommissions'
    AND INDEX_NAME = 'affiliateCommissions_order_unique'
);
SET @duplicateCommissionOrders = (
  SELECT COUNT(*) FROM (
    SELECT `orderId` FROM `affiliateCommissions`
    GROUP BY `orderId`
    HAVING COUNT(*) > 1
  ) AS duplicate_orders
);
SET @commissionOrderIndexStatement = IF(
  @commissionOrderIndexExists = 0 AND @duplicateCommissionOrders = 0,
  'CREATE UNIQUE INDEX `affiliateCommissions_order_unique` ON `affiliateCommissions` (`orderId`)',
  'SELECT 1'
);
PREPARE commissionOrderIndexStatement FROM @commissionOrderIndexStatement;
EXECUTE commissionOrderIndexStatement;
DEALLOCATE PREPARE commissionOrderIndexStatement;

--> statement-breakpoint

SET @commissionAffiliateStatusIndexExists = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'affiliateCommissions'
    AND INDEX_NAME = 'affiliateCommissions_affiliate_status_idx'
);
SET @commissionAffiliateStatusIndexStatement = IF(
  @commissionAffiliateStatusIndexExists = 0,
  'CREATE INDEX `affiliateCommissions_affiliate_status_idx` ON `affiliateCommissions` (`affiliateId`, `status`)',
  'SELECT 1'
);
PREPARE commissionAffiliateStatusIndexStatement FROM @commissionAffiliateStatusIndexStatement;
EXECUTE commissionAffiliateStatusIndexStatement;
DEALLOCATE PREPARE commissionAffiliateStatusIndexStatement;

-- Verificações pós-aplicação.
SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'orders'
  AND COLUMN_NAME IN ('affiliateCode', 'pointsUsed', 'affiliateBalanceUsed', 'pointsAwarded', 'benefitsReverted');

SELECT `orderId`, COUNT(*) AS duplicate_count
FROM `affiliateCommissions`
GROUP BY `orderId`
HAVING COUNT(*) > 1;

SELECT INDEX_NAME FROM INFORMATION_SCHEMA.STATISTICS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'affiliateCommissions'
  AND INDEX_NAME IN ('affiliateCommissions_order_unique', 'affiliateCommissions_affiliate_status_idx');
