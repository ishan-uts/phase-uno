'use client';

import { useRef, useState } from 'react';
import { API_BASE } from '../lib/api';
import DropZone, { DropZoneStatus } from '../components/DropZone';
import ImageGrid from '../components/ImageGrid';
import { GridItem } from '../components/ImageCard';
import DuplicateModal from '../components/DuplicateModal';
import StatsBar from '../components/StatsBar';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_MB = 10;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

const PIPELINE_STEPS = [
  'validating file...',
  'uploading to storage...',
  'normalising image...',
  'computing pHash...',
  'checking Redis cache...',
  'querying database...',
];

interface DuplicateInfo {
  matchedUploadId: string;
  distance: number;
}

function parseDuplicateInfo(reason?: string | null): DuplicateInfo | null {
  if (!reason) return null;
  const match = reason.match(/of upload ([0-9a-f-]{36}) \(distance: (\d+)\)/);
  if (!match) return null;
  return { matchedUploadId: match[1], distance: Number(match[2]) };
}

interface DuplicateModalState {
  uploadId: string;
  newPreviewUrl: string;
  matchedPreviewUrl: string;
  distance: number;
}

export default function Home() {
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dropStatus, setDropStatus] = useState<DropZoneStatus>('idle');
  const [step, setStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [items, setItems] = useState<GridItem[]>([]);
  const [duplicateModal, setDuplicateModal] = useState<DuplicateModalState | null>(null);

  const stepIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stepIndexRef = useRef(0);

  const startStepCycle = () => {
    stepIndexRef.current = 0;
    setStep(PIPELINE_STEPS[0]);
    stepIntervalRef.current = setInterval(() => {
      stepIndexRef.current = (stepIndexRef.current + 1) % PIPELINE_STEPS.length;
      setStep(PIPELINE_STEPS[stepIndexRef.current]);
    }, 900);
  };

  const stopStepCycle = () => {
    if (stepIntervalRef.current) clearInterval(stepIntervalRef.current);
    stepIntervalRef.current = null;
    setStep(null);
  };

  const clearPendingFile = () => {
    setPendingFile(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  const handleFileSelected = (candidate: File) => {
    if (!ACCEPTED_TYPES.includes(candidate.type)) {
      setError('Only JPEG, PNG, or WebP images are allowed');
      return;
    }
    if (candidate.size > MAX_SIZE_BYTES) {
      setError(`File must be ${MAX_SIZE_MB}MB or smaller`);
      return;
    }
    setError(null);
    setPendingFile(candidate);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(candidate);
    });
  };

  const handleResolved = (id: string, itemPreviewUrl: string, data: { status: string; flaggedReason?: string }) => {
    stopStepCycle();
    setDropStatus('idle');
    clearPendingFile();

    if (data.status === 'clean') {
      setItems((prev) => prev.map((it) => (it.id === id ? { ...it, status: 'accepted' } : it)));
      return;
    }

    if (data.status === 'failed') {
      setItems((prev) => prev.map((it) => (it.id === id ? { ...it, status: 'failed' } : it)));
      return;
    }

    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, status: 'duplicate' } : it)));
    const info = parseDuplicateInfo(data.flaggedReason);
    if (info) {
      setDuplicateModal({
        uploadId: id,
        newPreviewUrl: itemPreviewUrl,
        matchedPreviewUrl: `${API_BASE}/thumbs/${info.matchedUploadId}.jpg`,
        distance: info.distance,
      });
    }
  };

  const pollStatus = (id: string, itemPreviewUrl: string) => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE}/upload/${id}/status`);
        const data = await res.json();
        if (['clean', 'flagged', 'approved', 'rejected', 'failed'].includes(data.status)) {
          clearInterval(interval);
          handleResolved(id, itemPreviewUrl, data);
        }
      } catch {
        // keep polling
      }
    }, 2000);
  };

  const handleUpload = async () => {
    if (!pendingFile) return;
    const file = pendingFile;
    setDropStatus('uploading');
    setError(null);
    startStepCycle();

    const formData = new FormData();
    formData.append('file', file);
    formData.append('userId', 'demo-user');
    formData.append('mimeType', file.type);

    try {
      const tokenRes = await fetch(`${API_BASE}/auth/demo-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: 'demo-user' }),
      });
      if (!tokenRes.ok) {
        throw new Error('Could not authenticate with the API');
      }
      const { token } = await tokenRes.json();

      const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Upload failed');
      }

      const { id } = await res.json();
      setDropStatus('processing');

      const itemPreviewUrl = URL.createObjectURL(file);
      setItems((prev) => [{ id, previewUrl: itemPreviewUrl, filename: file.name, status: 'processing' }, ...prev]);

      const source = new EventSource(`${API_BASE}/upload/${id}/stream`);

      source.onmessage = (event) => {
        const data = JSON.parse(event.data);
        handleResolved(id, itemPreviewUrl, data);
        source.close();
      };

      source.onerror = () => {
        source.close();
        pollStatus(id, itemPreviewUrl);
      };
    } catch (err) {
      stopStepCycle();
      setDropStatus('idle');
      setError(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  const handleDiscard = async () => {
    if (!duplicateModal) return;
    await fetch(`${API_BASE}/flagged/${duplicateModal.uploadId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'rejected' }),
    });
    setDuplicateModal(null);
  };

  const handleAcceptAnyway = async () => {
    if (!duplicateModal) return;
    const { uploadId } = duplicateModal;
    await fetch(`${API_BASE}/flagged/${uploadId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'approved', reason: 'User override from duplicate modal' }),
    });
    setItems((prev) => prev.map((it) => (it.id === uploadId ? { ...it, status: 'accepted' } : it)));
    setDuplicateModal(null);
  };

  const acceptedCount = items.filter((it) => it.status === 'accepted').length;
  const duplicatesCount = items.filter((it) => it.status === 'duplicate').length;

  return (
    <>
      <main style={{ maxWidth: 860, margin: '0 auto', padding: '48px 24px 120px' }}>
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ color: 'white', fontSize: '2rem', fontWeight: 600, margin: 0 }}>Duplicate Detection</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.95rem', marginTop: '0.4rem' }}>
            Upload experience photos. Duplicates are flagged automatically.
          </p>
        </div>

        <DropZone
          status={dropStatus}
          step={step}
          pendingFile={pendingFile}
          previewUrl={previewUrl}
          error={error}
          dragActive={dragActive}
          maxSizeMb={MAX_SIZE_MB}
          onDragActiveChange={setDragActive}
          onFileSelected={handleFileSelected}
          onRemove={clearPendingFile}
          onUpload={handleUpload}
        />

        <ImageGrid items={items} />
      </main>

      <StatsBar total={items.length} accepted={acceptedCount} duplicates={duplicatesCount} />

      {duplicateModal && (
        <DuplicateModal
          newPreviewUrl={duplicateModal.newPreviewUrl}
          matchedPreviewUrl={duplicateModal.matchedPreviewUrl}
          distance={duplicateModal.distance}
          onDiscard={handleDiscard}
          onAcceptAnyway={handleAcceptAnyway}
        />
      )}
    </>
  );
}
