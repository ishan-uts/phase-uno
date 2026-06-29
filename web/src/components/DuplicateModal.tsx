'use client';

import { createPortal } from 'react-dom';

interface DuplicateModalProps {
  newPreviewUrl: string;
  matchedPreviewUrl: string;
  distance: number;
  onDiscard: () => void;
  onAcceptAnyway: () => void;
}

function WarningIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <path
        d="M12 3.5 21 19.5H3L12 3.5Z"
        stroke="#ff5b5b"
        strokeWidth="1.6"
        strokeLinejoin="round"
        fill="rgba(255,91,91,0.1)"
      />
      <path d="M12 10v4" stroke="#ff5b5b" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="12" cy="16.5" r="0.9" fill="#ff5b5b" />
    </svg>
  );
}

const HASH_BITS = 64;

export default function DuplicateModal({
  newPreviewUrl,
  matchedPreviewUrl,
  distance,
  onDiscard,
  onAcceptAnyway,
}: DuplicateModalProps) {
  const similarity = Math.round(((HASH_BITS - distance) / HASH_BITS) * 100);
  const filledSegments = Math.round(similarity / 10);
  const segments = Array.from({ length: 10 }, (_, i) => i < filledSegments);

  return createPortal(
    <div className="modal-backdrop">
      <div
        style={{
          background: '#161b2e',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 16,
          width: 520,
          maxWidth: '90vw',
          padding: '1.5rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
          <WarningIcon />
          <div>
            <h2 style={{ margin: 0, color: 'white', fontSize: '1rem', fontWeight: 500 }}>Duplicate detected</h2>
            <p style={{ margin: '0.2rem 0 0', color: '#94a3b8', fontSize: '0.85rem' }}>
              This image is too similar to an existing upload.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', marginTop: '1.25rem', gap: '0.75rem' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p className="mono" style={{ margin: '0 0 0.4rem', fontSize: '0.68rem', color: '#94a3b8', textTransform: 'uppercase' }}>
              New upload
            </p>
            <img
              src={newPreviewUrl}
              alt="New upload"
              style={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', borderRadius: 10 }}
            />
          </div>

          <div style={{ position: 'relative', width: 1, alignSelf: 'stretch', background: 'rgba(255,255,255,0.1)' }}>
            <span
              className="mono"
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                whiteSpace: 'nowrap',
                background: '#0d0f1a',
                color: '#ff5b5b',
                border: '1px solid rgba(255,91,91,0.4)',
                padding: '3px 8px',
                borderRadius: 999,
                fontSize: '0.7rem',
              }}
            >
              {similarity}% match
            </span>
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <p className="mono" style={{ margin: '0 0 0.4rem', fontSize: '0.68rem', color: '#94a3b8', textTransform: 'uppercase' }}>
              Matched image
            </p>
            <img
              src={matchedPreviewUrl}
              alt="Matched image"
              style={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', borderRadius: 10 }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '1.25rem' }}>
          <span style={{ color: '#94a3b8', fontSize: '0.82rem' }}>Similarity</span>
          <div style={{ display: 'flex', gap: 3, flex: 1 }}>
            {segments.map((filled, i) => (
              <span
                key={i}
                style={{
                  flex: 1,
                  height: 6,
                  borderRadius: 2,
                  background: filled ? '#ff5b5b' : 'rgba(255,255,255,0.1)',
                }}
              />
            ))}
          </div>
          <span className="mono" style={{ color: '#ff5b5b', fontSize: '0.82rem', minWidth: 40, textAlign: 'right' }}>
            {similarity}%
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '1.5rem' }}>
          <button
            onClick={onDiscard}
            style={{
              background: '#ff5b5b',
              color: 'white',
              border: 'none',
              padding: '0.7rem',
              borderRadius: 10,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Discard upload
          </button>
          <button
            onClick={onAcceptAnyway}
            style={{
              background: 'transparent',
              color: '#cbd5e1',
              border: '1px solid rgba(255,255,255,0.15)',
              padding: '0.7rem',
              borderRadius: 10,
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Accept anyway (override)
          </button>
        </div>

        <p style={{ textAlign: 'center', color: '#64748b', fontSize: '0.72rem', marginTop: '0.75rem', marginBottom: 0 }}>
          Accepted overrides are logged for admin review.
        </p>
      </div>
    </div>,
    document.body
  );
}
