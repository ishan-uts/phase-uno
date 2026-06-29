export type GridItemStatus = 'processing' | 'accepted' | 'duplicate' | 'failed';

export interface GridItem {
  id: string;
  previewUrl: string;
  filename: string;
  status: GridItemStatus;
}

const BAR_COLOR: Record<Exclude<GridItemStatus, 'processing'>, string> = {
  accepted: '#22C97A',
  duplicate: '#FF5B5B',
  failed: '#9333EA',
};

export default function ImageCard({ item, index }: { item: GridItem; index: number }) {
  return (
    <div
      className="gallery-card fade-in"
      style={{ display: 'flex', flexDirection: 'column', animationDelay: `${index * 40}ms` }}
    >
      <div style={{ aspectRatio: '1 / 1', background: '#0d0f1a' }}>
        <img
          src={item.previewUrl}
          alt={item.filename}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      </div>
      <p
        className="mono"
        title={item.filename}
        style={{
          margin: 0,
          padding: '0.5rem 0.6rem',
          fontSize: '0.72rem',
          color: '#cbd5e1',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {item.filename}
      </p>
      <div
        key={item.status}
        className={`status-bar${item.status === 'processing' ? ' processing' : ''}`}
        style={item.status === 'processing' ? undefined : { background: BAR_COLOR[item.status] }}
      />
    </div>
  );
}
