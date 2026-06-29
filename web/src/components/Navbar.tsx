'use client';

import { useEffect, useState } from 'react';
import { API_BASE } from '../lib/api';
import WsStatusDot, { ConnectionStatus } from './WsStatusDot';

const HEALTH_CHECK_INTERVAL_MS = 5000;

function useApiConnection(): ConnectionStatus {
  const [status, setStatus] = useState<ConnectionStatus>('connecting');

  useEffect(() => {
    let cancelled = false;

    const check = async () => {
      try {
        const res = await fetch(`${API_BASE}/flagged`, { cache: 'no-store' });
        if (!cancelled) setStatus(res.ok ? 'connected' : 'disconnected');
      } catch {
        if (!cancelled) setStatus('disconnected');
      }
    };

    check();
    const interval = setInterval(check, HEALTH_CHECK_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return status;
}

function LogoMark() {
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
      <rect x="2" y="6" width="16" height="13" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1.2" />
      <circle cx="6.5" cy="11" r="1.4" fill="#475569" />
      <path d="M3 17l4-4 3 3 4-5 3 4" stroke="#64748b" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="9" y="9" width="16" height="13" rx="3" fill="#161b2e" stroke="#6378ff" strokeWidth="1.2" />
      <circle cx="13.5" cy="14" r="1.4" fill="#6378ff" />
      <path d="M10 20l4-4 3 3 4-5 3 4" stroke="#8b9aff" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M22 17.5l4-1.5 4 1.5v3.5c0 2.5-1.8 4.3-4 5-2.2-.7-4-2.5-4-5v-3.5z"
        fill="#0d0f1a"
        stroke="#22c97a"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M24.3 21.2l1.2 1.2 2-2.2" stroke="#22c97a" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Navbar() {
  const connection = useApiConnection();

  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '1rem 1.5rem',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <LogoMark />
        <span style={{ color: 'white', fontWeight: 600, fontSize: '1.05rem' }}>ImageGuard</span>
      </div>

      <div
        className="mono"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          background: 'rgba(255,255,255,0.06)',
          color: '#94a3b8',
          padding: '5px 12px',
          borderRadius: 999,
          fontSize: '0.75rem',
        }}
      >
        <WsStatusDot status={connection} />
        pHash v2 · Hamming ≤10
      </div>
    </header>
  );
}
