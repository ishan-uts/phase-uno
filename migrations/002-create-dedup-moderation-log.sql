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
