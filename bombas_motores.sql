-- Script para criar o banco de dados e tabelas usadas pelo sistema
-- Execute em um servidor MySQL/MariaDB:

CREATE DATABASE IF NOT EXISTS `controle_etanol` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE `controle_etanol`;

CREATE TABLE IF NOT EXISTS `bombas_motores` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `quantidade` INT,
  `equipamento` VARCHAR(255),
  `area` VARCHAR(100),
  `manut_eletrica` VARCHAR(255),
  `manut_mecanica` VARCHAR(255),
  `bomba` VARCHAR(255),
  `bomba_manutencao` TINYINT(1) DEFAULT 0,
  `motor` VARCHAR(255),
  `motor_manutencao` TINYINT(1) DEFAULT 0,
  `anotacoes` TEXT,
  `comentario_oficina` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(100) UNIQUE,
  `password_hash` VARCHAR(255),
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Observação: o servidor Node.js também cria essas tabelas automaticamente e
-- cria um usuário padrão 'admin' com senha definida na variável de ambiente
-- DEFAULT_ADMIN_PASS ou usando a senha padrão 'Fiordelice2026!'.
