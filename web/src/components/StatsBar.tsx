import Link from 'next/link';

interface StatsBarProps {
  total: number;
  accepted: number;
  duplicates: number;
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div className="mono" style={{ color: 'white', fontSize: '1.3rem', fontWeight: 600 }}>
        {value}
      </div>
      <div style={{ color: '#64748b', fontSize: '0.72rem', marginTop: 2 }}>{label}</div>
    </div>
  );
}

export default function StatsBar({ total, accepted, duplicates }: StatsBarProps) {
  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        background: 'rgba(13,15,26,0.9)',
        backdropFilter: 'blur(10px)',
        borderTop: '1px solid rgba(255,255,255,0.06)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0.85rem 1.5rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
        <Stat value={total} label="Total uploaded" />
        <div style={{ width: 1, height: 28, background: 'rgba(255,255,255,0.08)' }} />
        <Stat value={accepted} label="Accepted" />
        <div style={{ width: 1, height: 28, background: 'rgba(255,255,255,0.08)' }} />
        <Stat value={duplicates} label="Duplicates flagged" />
      </div>

      <Link
        href="/flagged"
        className="mono"
        style={{
          position: 'absolute',
          right: '1.5rem',
          background: 'rgba(255,255,255,0.06)',
          color: '#cbd5e1',
          padding: '6px 14px',
          borderRadius: 999,
          fontSize: '0.78rem',
          textDecoration: 'none',
        }}
      >
        Review queue →
      </Link>
    </div>
  );
}
