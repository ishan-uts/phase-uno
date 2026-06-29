'use client';

import { useRef } from 'react';

export type DropZoneStatus = 'idle' | 'uploading' | 'processing';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface DropZoneProps {
  status: DropZoneStatus;
  step: string | null;
  pendingFile: File | null;
  previewUrl: string | null;
  error: string | null;
  dragActive: boolean;
  maxSizeMb: number;
  onDragActiveChange: (active: boolean) => void;
  onFileSelected: (file: File) => void;
  onRemove: () => void;
  onUpload: () => void;
}

function UploadStackIcon() {
  return (
    <svg className="dropzone-icon" width="44" height="44" viewBox="0 0 44 44" fill="none">
      <rect x="6" y="20" width="22" height="16" rx="3" fill="rgba(99,120,255,0.08)" stroke="#475569" strokeWidth="1.4" />
      <circle cx="11" cy="25" r="1.6" fill="#475569" />
      <path d="M7 33l5-5 4 4 5-6 5 5" stroke="#64748b" strokeWidth="1.3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="14" y="13" width="22" height="16" rx="3" fill="rgba(99,120,255,0.1)" stroke="#6378ff" strokeWidth="1.4" />
      <circle cx="19" cy="18" r="1.6" fill="#6378ff" />
      <path d="M15 26l5-5 4 4 5-6 5 5" stroke="#8b9aff" strokeWidth="1.3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M25 9V1m0 0-3.5 3.5M25 1l3.5 3.5" stroke="#6378ff" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ProgressRing() {
  return (
    <svg width="44" height="44" viewBox="0 0 40 40" fill="none">
      <circle cx="20" cy="20" r="16" stroke="rgba(99,120,255,0.15)" strokeWidth="3" />
      <circle
        className="progress-ring-circle"
        cx="20"
        cy="20"
        r="16"
        stroke="#6378ff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="70 30"
      />
    </svg>
  );
}

export default function DropZone({
  status,
  step,
  pendingFile,
  previewUrl,
  error,
  dragActive,
  maxSizeMb,
  onDragActiveChange,
  onFileSelected,
  onRemove,
  onUpload,
}: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const busy = status !== 'idle';

  return (
    <div
      style={{
        background: 'rgba(255,255,255,0.02)',
        borderRadius: 20,
        padding: '1.75rem',
        border: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      <div
        className={`dropzone${dragActive ? ' active' : ''}`}
        onClick={() => !busy && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          if (!busy) onDragActiveChange(true);
        }}
        onDragLeave={() => onDragActiveChange(false)}
        onDrop={(e) => {
          e.preventDefault();
          onDragActiveChange(false);
          if (busy) return;
          const dropped = e.dataTransfer.files?.[0];
          if (dropped) onFileSelected(dropped);
        }}
        style={{ cursor: busy ? 'default' : 'pointer' }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(',')}
          hidden
          disabled={busy}
          onChange={(e) => {
            const selected = e.target.files?.[0];
            if (selected) onFileSelected(selected);
          }}
        />

        {status === 'idle' && (
          <>
            <UploadStackIcon />
            <p style={{ margin: '0.85rem 0 0.3rem', color: 'white', fontWeight: 500, fontSize: '1rem' }}>
              Drop images here
            </p>
            <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.85rem' }}>
              or{' '}
              <span style={{ color: '#6378ff', textDecoration: 'underline', cursor: 'pointer' }}>
                browse files
              </span>
            </p>
          </>
        )}

        {busy && (
          <>
            <ProgressRing />
            <p key={step} className="mono step-text" style={{ marginTop: '0.85rem', color: '#6378ff', fontSize: '0.85rem' }}>
              → {step}
            </p>
          </>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          gap: '0.5rem',
          flexWrap: 'wrap',
          marginTop: '1rem',
        }}
      >
        {['JPG', 'PNG', 'WEBP'].map((fmt) => (
          <span key={fmt} className="format-pill mono">
            {fmt}
          </span>
        ))}
      </div>
      <p style={{ textAlign: 'center', color: '#64748b', fontSize: '0.78rem', marginTop: '0.5rem', marginBottom: 0 }}>
        Max {maxSizeMb}MB per file
      </p>

      {error && (
        <p
          className="fade-in"
          style={{
            color: '#ff8a8a',
            background: 'rgba(255,91,91,0.1)',
            padding: '0.5rem 0.75rem',
            borderRadius: 8,
            marginTop: '1rem',
            fontSize: '0.85rem',
          }}
        >
          {error}
        </p>
      )}

      {pendingFile && status === 'idle' && (
        <div
          className="fade-in"
          style={{
            marginTop: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            background: 'rgba(255,255,255,0.04)',
            padding: '0.6rem 0.75rem',
            borderRadius: 10,
          }}
        >
          {previewUrl && (
            <img
              src={previewUrl}
              alt={pendingFile.name}
              width={40}
              height={40}
              style={{ borderRadius: 8, objectFit: 'cover' }}
            />
          )}
          <span className="mono" style={{ flex: 1, fontSize: '0.82rem', color: '#cbd5e1' }}>
            {pendingFile.name} <span style={{ color: '#64748b' }}>({(pendingFile.size / 1024).toFixed(1)} KB)</span>
          </span>
          <button className="remove-btn" onClick={onRemove} aria-label="Remove file">
            ×
          </button>
        </div>
      )}

      {pendingFile && status === 'idle' && (
        <button className="upload-btn" onClick={onUpload} style={{ marginTop: '1rem', width: '100%' }}>
          Upload
        </button>
      )}
    </div>
  );
}
