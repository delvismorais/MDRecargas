-- MD Recargas — contactos de marketing e consentimento
-- Seguro para executar mais de uma vez.
-- Não apaga dados, não renomeia tabelas e não altera produtos, pedidos ou utilizadores.

CREATE TABLE IF NOT EXISTS `manualLeads` (
  `id` int AUTO_INCREMENT NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NULL,
  `phone` varchar(50) NULL,
  `emailMarketingPermission` enum('subscribed','permission_required') NOT NULL DEFAULT 'permission_required',
  `whatsappMarketingPermission` enum('subscribed','permission_required') NOT NULL DEFAULT 'permission_required',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
);

SET @md_email_permission_sql = IF(
  EXISTS(
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'manualLeads'
      AND column_name = 'emailMarketingPermission'
  ),
  'SELECT 1',
  'ALTER TABLE `manualLeads` ADD COLUMN `emailMarketingPermission` enum(''subscribed'',''permission_required'') NOT NULL DEFAULT ''permission_required'''
);
PREPARE md_email_permission_stmt FROM @md_email_permission_sql;
EXECUTE md_email_permission_stmt;
DEALLOCATE PREPARE md_email_permission_stmt;

SET @md_whatsapp_permission_sql = IF(
  EXISTS(
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'manualLeads'
      AND column_name = 'whatsappMarketingPermission'
  ),
  'SELECT 1',
  'ALTER TABLE `manualLeads` ADD COLUMN `whatsappMarketingPermission` enum(''subscribed'',''permission_required'') NOT NULL DEFAULT ''permission_required'''
);
PREPARE md_whatsapp_permission_stmt FROM @md_whatsapp_permission_sql;
EXECUTE md_whatsapp_permission_stmt;
DEALLOCATE PREPARE md_whatsapp_permission_stmt;

-- Verificação opcional após a execução:
-- SELECT id, name, email, emailMarketingPermission, whatsappMarketingPermission FROM manualLeads ORDER BY id DESC;

SELECT 'manualLeads e consentimentos verificados com sucesso' AS status;

COMMIT;

-- Atenção: o administrador deve marcar autorização somente quando possuir consentimento válido do contacto.

-- Fim da migração.
