import ImageCard, { GridItem } from './ImageCard';

function CountBadge({ count }: { count: number }) {
  return (
    <span
      className="mono"
      style={{
        background: 'rgba(255,255,255,0.06)',
        color: '#94a3b8',
        fontSize: '0.72rem',
        padding: '2px 8px',
        borderRadius: 999,
      }}
    >
      {count}
    </span>
  );
}

function Column({ title, items }: { title: string; items: GridItem[] }) {
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
        <h2 style={{ fontSize: '0.95rem', color: '#e2e8f0', margin: 0, fontWeight: 600 }}>{title}</h2>
        <CountBadge count={items.length} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '1rem' }}>
        {items.map((item, index) => (
          <ImageCard key={item.id} item={item} index={index} />
        ))}
      </div>
    </div>
  );
}

export default function ImageGrid({ items }: { items: GridItem[] }) {
  const accepted = items.filter((item) => item.status !== 'duplicate' && item.status !== 'failed');
  const flagged = items.filter((item) => item.status === 'duplicate' || item.status === 'failed');

  if (items.length === 0) return null;

  return (
    <div style={{ display: 'flex', gap: '2rem', marginTop: '2.5rem' }}>
      <Column title="Accepted" items={accepted} />
      <div style={{ width: 1, background: '#1e293b', alignSelf: 'stretch' }} />
      <Column title="Flagged" items={flagged} />
    </div>
  );
}
