import ModerationActions from './ModerationActions';
import { API_BASE } from '../../lib/api';

interface FlaggedUpload {
  id: string;
  filename: string;
  flagged_reason: string | null;
  created_at: string;
}

async function getFlagged(): Promise<FlaggedUpload[]> {
  const res = await fetch(`${API_BASE}/flagged`, { cache: 'no-store' });
  return res.json();
}

export default async function FlaggedPage() {
  const uploads = await getFlagged();

  return (
    <main style={{ maxWidth: 960, margin: '0 auto', padding: '48px 24px' }}>
      <h1 style={{ color: 'white', fontSize: '1.75rem', fontWeight: 600, margin: '0 0 1.5rem' }}>Review queue</h1>

      {uploads.length === 0 ? (
        <p style={{ color: '#64748b' }}>No flagged uploads.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {uploads.map((upload) => (
            <div
              key={upload.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                background: '#161b2e',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: 12,
                padding: '0.75rem 1rem',
              }}
            >
              <img
                src={`${API_BASE}/thumbs/${upload.id}.jpg`}
                alt={upload.filename}
                width={56}
                height={56}
                style={{ objectFit: 'cover', borderRadius: 8 }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p className="mono" style={{ margin: 0, color: '#e2e8f0', fontSize: '0.85rem' }}>
                  {upload.filename}
                </p>
                <p style={{ margin: '0.2rem 0 0', color: '#ff8a8a', fontSize: '0.78rem' }}>
                  {upload.flagged_reason}
                </p>
                <p style={{ margin: '0.2rem 0 0', color: '#64748b', fontSize: '0.72rem' }}>
                  {new Date(upload.created_at).toLocaleString()}
                </p>
              </div>
              <ModerationActions uploadId={upload.id} />
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
