CREATE TABLE IF NOT EXISTS dedup_uploads (
  id             VARCHAR(36)  PRIMARY KEY DEFAULT (UUID()),
  external_id    VARCHAR(255),
  user_id        VARCHAR(255) NOT NULL,
  filename       VARCHAR(255) NOT NULL,
  file_path      TEXT         NOT NULL,
  thumb_path     TEXT,
  phash          CHAR(16),
  status         ENUM('pending','processing','clean','flagged','approved','rejected','failed') DEFAULT 'pending',
  flagged_reason VARCHAR(255),
  created_at     TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  INDEX (phash),
  INDEX (status),
  INDEX (user_id),
  -- Optimises getFlaggedUploads(): WHERE status = 'flagged' ORDER BY created_at DESC
  INDEX idx_status_created (status, created_at DESC)
);

CREATE TABLE IF NOT EXISTS dedup_moderation_log (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  upload_id  VARCHAR(36) NOT NULL REFERENCES dedup_uploads(id),
  action     VARCHAR(64) NOT NULL,
  reason     TEXT,
  actor_id   VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  -- Optimises looking up the moderation/audit history for a given upload_id
  INDEX idx_log_upload (upload_id)
);
