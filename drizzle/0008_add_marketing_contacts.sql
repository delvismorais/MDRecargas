CREATE TABLE IF NOT EXISTS `marketingContacts` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `name` varchar(200),
  `email` varchar(320),
  `phone` varchar(50),
  `source` varchar(100) NOT NULL DEFAULT 'Importado',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
