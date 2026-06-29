'use client';

import { useRouter } from 'next/navigation';
import { API_BASE } from '../../lib/api';

export default function ModerationActions({ uploadId }: { uploadId: string }) {
  const router = useRouter();

  const moderate = async (action: 'approved' | 'rejected') => {
    await fetch(`${API_BASE}/flagged/${uploadId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    router.refresh();
  };

  return (
    <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
      <button
        onClick={() => moderate('approved')}
        style={{
          background: 'rgba(34,201,122,0.12)',
          color: '#22c97a',
          border: '1px solid rgba(34,201,122,0.3)',
          borderRadius: 8,
          padding: '0.4rem 0.8rem',
          fontSize: '0.82rem',
          cursor: 'pointer',
        }}
      >
        Approve
      </button>
      <button
        onClick={() => moderate('rejected')}
        style={{
          background: 'rgba(255,91,91,0.12)',
          color: '#ff5b5b',
          border: '1px solid rgba(255,91,91,0.3)',
          borderRadius: 8,
          padding: '0.4rem 0.8rem',
          fontSize: '0.82rem',
          cursor: 'pointer',
        }}
      >
        Reject
      </button>
    </div>
  );
}
