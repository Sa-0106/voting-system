-- ============================================================
-- Smart Secure Voting System – MySQL Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS voting_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE voting_db;

-- ─────────────────────────────────────────────
-- ADMINS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admins (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username        VARCHAR(50)  NOT NULL UNIQUE,
  password_hash   VARCHAR(255) NOT NULL,
  email           VARCHAR(100) NOT NULL UNIQUE,
  role            ENUM('super_admin', 'admin', 'observer') NOT NULL DEFAULT 'admin',
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────
-- VOTERS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS voters (
  id                          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name                   VARCHAR(100) NOT NULL,
  phone                       VARCHAR(15)  NOT NULL UNIQUE,
  voter_id                    VARCHAR(30)  NOT NULL UNIQUE,
  aadhaar_hash                VARCHAR(64)  NULL COMMENT 'SHA-256 of Aadhaar number',
  face_encoding_path          VARCHAR(255) NULL COMMENT 'Path to .pkl face encoding file',
  fingerprint_credential_id   TEXT         NULL COMMENT 'WebAuthn credential ID (Base64)',
  fingerprint_public_key      TEXT         NULL COMMENT 'WebAuthn public key (Base64)',
  is_face_enrolled            TINYINT(1)   NOT NULL DEFAULT 0,
  is_fingerprint_enrolled     TINYINT(1)   NOT NULL DEFAULT 0,
  is_active                   TINYINT(1)   NOT NULL DEFAULT 1,
  created_at                  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at                  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────
-- OTP LOGS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS otp_logs (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  phone       VARCHAR(15)  NOT NULL,
  otp_hash    VARCHAR(64)  NOT NULL COMMENT 'SHA-256 of the OTP',
  purpose     ENUM('login', 'registration') NOT NULL DEFAULT 'login',
  expires_at  DATETIME     NOT NULL,
  is_used     TINYINT(1)   NOT NULL DEFAULT 0,
  attempts    TINYINT      NOT NULL DEFAULT 0,
  ip_address  VARCHAR(45)  NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_phone (phone),
  INDEX idx_expires (expires_at)
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────
-- ELECTIONS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS elections (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title         VARCHAR(200) NOT NULL,
  description   TEXT         NULL,
  start_time    DATETIME     NOT NULL,
  end_time      DATETIME     NOT NULL,
  status        ENUM('draft', 'active', 'paused', 'closed') NOT NULL DEFAULT 'draft',
  created_by    INT UNSIGNED NOT NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES admins(id),
  INDEX idx_status (status),
  INDEX idx_time (start_time, end_time)
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────
-- CANDIDATES
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS candidates (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  election_id   INT UNSIGNED NOT NULL,
  full_name     VARCHAR(100) NOT NULL,
  party         VARCHAR(100) NULL,
  symbol        VARCHAR(100) NULL COMMENT 'Party symbol name or emoji',
  photo_url     VARCHAR(255) NULL,
  bio           TEXT         NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (election_id) REFERENCES elections(id) ON DELETE CASCADE,
  INDEX idx_election (election_id)
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────
-- VOTES  (heart of the system)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS votes (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  voter_id      INT UNSIGNED NOT NULL,
  election_id   INT UNSIGNED NOT NULL,
  candidate_id  INT UNSIGNED NOT NULL,
  voted_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ip_address    VARCHAR(45)  NULL,
  FOREIGN KEY (voter_id)    REFERENCES voters(id),
  FOREIGN KEY (election_id) REFERENCES elections(id),
  FOREIGN KEY (candidate_id)REFERENCES candidates(id),
  -- Enforce ONE vote per voter per election at DB level
  UNIQUE KEY uq_voter_election (voter_id, election_id),
  INDEX idx_election (election_id)
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────
-- AUDIT LOG
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_logs (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  actor_type  ENUM('voter', 'admin') NOT NULL,
  actor_id    INT UNSIGNED  NOT NULL,
  action      VARCHAR(100)  NOT NULL,
  details     JSON          NULL,
  ip_address  VARCHAR(45)   NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_actor (actor_type, actor_id),
  INDEX idx_action (action)
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────
-- SEED: Default super-admin (password: Admin@123)
-- Run bcrypt externally to regenerate hash if needed
-- ─────────────────────────────────────────────
INSERT IGNORE INTO admins (username, password_hash, email, role)
VALUES (
  'superadmin',
  '$2b$10$KIXkB9fXwVhB1Y1Z1Z1Z1ePz8K6Q5t5Dk5m2pMQ.XXXXXXXXXX',
  'admin@votingsystem.com',
  'super_admin'
);
