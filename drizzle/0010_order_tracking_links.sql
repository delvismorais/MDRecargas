-- MD Recargas: códigos curtos e opacos para acompanhamento de pedidos.
-- Apenas o hash SHA-256 do código é persistido.
CREATE TABLE IF NOT EXISTS orderTrackingLinks (
  id INT NOT NULL AUTO_INCREMENT,
  orderId INT NOT NULL,
  tokenHash CHAR(64) NOT NULL,
  expiresAt TIMESTAMP NOT NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY orderTrackingLinks_tokenHash_uq (tokenHash),
  KEY orderTrackingLinks_orderId_idx (orderId),
  KEY orderTrackingLinks_expiresAt_idx (expiresAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
