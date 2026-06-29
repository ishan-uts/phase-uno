import mysql from 'mysql2/promise';
import { randomUUID } from 'crypto';

export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  database: process.env.DB_NAME || 'phash_db',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
});

export type UploadStatus =
  | 'pending'
  | 'processing'
  | 'clean'
  | 'flagged'
  | 'approved'
  | 'rejected'
  | 'failed';

export interface UploadRow {
  id: string;
  external_id: string | null;
  user_id: string;
  filename: string;
  file_path: string;
  thumb_path: string | null;
  phash: string | null;
  status: UploadStatus;
  flagged_reason: string | null;
  created_at: Date;
}

export async function insertUpload(
  userId: string,
  filename: string,
  filePath: string,
  externalId?: string
): Promise<string> {
  const id = randomUUID();
  await pool.execute(
    `INSERT INTO dedup_uploads (id, external_id, user_id, filename, file_path, status)
     VALUES (?, ?, ?, ?, ?, 'pending')`,
    [id, externalId ?? null, userId, filename, filePath]
  );
  return id;
}

export async function updateUploadResult(
  id: string,
  status: UploadStatus,
  phash?: string,
  thumbPath?: string,
  flaggedReason?: string
): Promise<void> {
  await pool.execute(
    `UPDATE dedup_uploads
     SET status = ?,
         phash = COALESCE(?, phash),
         thumb_path = COALESCE(?, thumb_path),
         flagged_reason = COALESCE(?, flagged_reason)
     WHERE id = ?`,
    [status, phash ?? null, thumbPath ?? null, flaggedReason ?? null, id]
  );
}

export async function getUploadById(id: string): Promise<UploadRow | null> {
  const [rows] = await pool.execute('SELECT * FROM dedup_uploads WHERE id = ?', [id]);
  const result = rows as UploadRow[];
  return result[0] ?? null;
}

export async function getFlaggedUploads(): Promise<UploadRow[]> {
  const [rows] = await pool.execute(
    `SELECT * FROM dedup_uploads WHERE status = 'flagged' ORDER BY created_at DESC`
  );
  return rows as UploadRow[];
}

export async function getRecentPhashes(
  limit = 1000
): Promise<Array<{ id: string; phash: string }>> {
  const safeLimit = Number.isInteger(limit) ? limit : 1000;
  const [rows] = await pool.query(
    `SELECT id, phash FROM dedup_uploads WHERE phash IS NOT NULL ORDER BY created_at DESC LIMIT ${safeLimit}`
  );
  return rows as Array<{ id: string; phash: string }>;
}

export async function updateModerationAction(
  uploadId: string,
  action: string,
  reason?: string,
  actorId?: string
): Promise<void> {
  await pool.execute(
    `INSERT INTO dedup_moderation_log (upload_id, action, reason, actor_id) VALUES (?, ?, ?, ?)`,
    [uploadId, action, reason ?? null, actorId ?? null]
  );
}
