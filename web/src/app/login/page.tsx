'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || 'Login failed');
      return;
    }

    router.push('/flagged');
  };

  return (
    <main style={{ maxWidth: 360, margin: '4rem auto', padding: '0 1.5rem' }}>
      <h1 style={{ color: 'white', fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem' }}>
        Admin Login
      </h1>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          style={{ padding: '0.6rem 0.75rem', borderRadius: 8, border: '1px solid rgba(255,255,255,0.15)', background: '#161b2e', color: 'white' }}
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ padding: '0.6rem 0.75rem', borderRadius: 8, border: '1px solid rgba(255,255,255,0.15)', background: '#161b2e', color: 'white' }}
        />
        {error && <p style={{ color: '#ff5b5b', fontSize: '0.85rem', margin: 0 }}>{error}</p>}
        <button
          type="submit"
          className="upload-btn"
          style={{ marginTop: '0.5rem' }}
        >
          Log in
        </button>
      </form>
    </main>
  );
}
