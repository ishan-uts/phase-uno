export type ConnectionStatus = 'connected' | 'connecting' | 'disconnected';

const STATUS_COLOR: Record<ConnectionStatus, string> = {
  connected: '#22C97A',
  connecting: '#F5A623',
  disconnected: '#FF5B5B',
};

export default function WsStatusDot({ status }: { status: ConnectionStatus }) {
  return (
    <span
      role="status"
      aria-label={`API connection: ${status}`}
      title={`API connection: ${status}`}
      className={status === 'connected' ? 'ws-dot-pulse' : undefined}
      style={{
        display: 'inline-block',
        width: 8,
        height: 8,
        borderRadius: '50%',
        background: STATUS_COLOR[status],
      }}
    />
  );
}
