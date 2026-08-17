-- MD Recargas: notificações de afiliados, modelos de e-mail e recuperação de vendas
-- Seguro para executar mais de uma vez. Não altera nem remove tabelas comerciais existentes.

CREATE TABLE IF NOT EXISTS `affiliateNotificationEvents` (
  `id` int NOT NULL AUTO_INCREMENT,
  `eventKey` varchar(180) NOT NULL,
  `affiliateId` int NOT NULL,
  `orderId` int DEFAULT NULL,
  `eventType` enum('sale_created','sale_completed','cart_recovery','welcome') NOT NULL,
  `channel` enum('email','sms') NOT NULL,
  `destination` varchar(320) NOT NULL,
  `status` enum('queued','sent','failed') NOT NULL DEFAULT 'queued',
  `providerId` varchar(255) DEFAULT NULL,
  `errorMessage` text,
  `sentAt` timestamp NULL DEFAULT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `affiliateNotificationEvents_eventKey_unique` (`eventKey`),
  KEY `affiliateNotificationEvents_affiliate_type_idx` (`affiliateId`,`eventType`),
  KEY `affiliateNotificationEvents_order_type_idx` (`orderId`,`eventType`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `emailTemplates` (
  `id` int NOT NULL AUTO_INCREMENT,
  `slug` varchar(100) NOT NULL,
  `name` varchar(160) NOT NULL,
  `audience` enum('customer','affiliate','recovery') NOT NULL,
  `subjectTemplate` text NOT NULL,
  `introTemplate` text NOT NULL,
  `messageTemplate` text NOT NULL,
  `ctaLabel` varchar(80) NOT NULL,
  `isActive` tinyint unsigned NOT NULL DEFAULT 1,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `emailTemplates_slug_unique` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Modelos iniciais. INSERT IGNORE evita duplicidade e não substitui personalizações existentes.
INSERT IGNORE INTO `emailTemplates`
  (`slug`,`name`,`audience`,`subjectTemplate`,`introTemplate`,`messageTemplate`,`ctaLabel`)
VALUES
  ('affiliate-sale-created','Nova venda atribuída','affiliate','Nova venda atribuída ao seu código','Uma nova venda foi associada ao seu código de afiliado MD.','A comissão será validada quando o pedido for concluído conforme as regras do programa.','Ver área de afiliado'),
  ('affiliate-sale-completed','Venda concluída','affiliate','Venda concluída: comissão validada','Uma venda atribuída ao seu código foi concluída com sucesso.','A comissão correspondente foi validada no seu saldo de afiliado.','Consultar comissões'),
  ('affiliate-welcome','Boas-vindas ao afiliado','affiliate','Bem-vindo ao programa de afiliados MD','Agora você pode recomendar a MD Recargas e acompanhar os seus resultados.','Use o seu código com responsabilidade e consulte as regras do programa.','Abrir área de afiliado'),
  ('cart-recovery','Recuperação de venda','recovery','Ainda pensando na sua recarga?','Os produtos que você consultou continuam esperando por você na MD Recargas.','Volte ao site para concluir a compra quando estiver pronto.','Voltar à loja');


CREATE TABLE IF NOT EXISTS `emailDeliveryEvents` (
  `id` int NOT NULL AUTO_INCREMENT,
  `eventKey` varchar(180) NOT NULL,
  `orderId` int DEFAULT NULL,
  `eventType` enum('order_update','pending_recovery') NOT NULL,
  `destination` varchar(320) NOT NULL,
  `status` enum('queued','sent','failed') NOT NULL DEFAULT 'queued',
  `providerId` varchar(255) DEFAULT NULL,
  `errorMessage` text,
  `sentAt` timestamp NULL DEFAULT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `emailDeliveryEvents_eventKey_unique` (`eventKey`),
  KEY `emailDeliveryEvents_order_type_idx` (`orderId`,`eventType`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
