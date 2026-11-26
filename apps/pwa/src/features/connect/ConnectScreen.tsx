import { useState, type FormEvent } from 'react';
import { Icon } from '@/components/Icon';
import { Spinner } from '@/components/ui';
import { ApiError } from '@/core/api/client';
import { healthApi } from '@/core/api/endpoints';
import { apiKeyStore } from '@/core/storage';

/** First open on a device: the backend's API key, typed in once and kept on
 * this device only (it's never part of the app's code). */
export function ConnectScreen({ onConnected }: { onConnected: () => void }) {
  const [key, setKey] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setChecking(true);
    setError(null);
    try {
      await healthApi.check(key.trim());
      apiKeyStore.set(key.trim());
      onConnected();
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? "That key doesn't match the server's API_KEY. Check it and try again."
          : "Couldn't reach the Thryve server. Check your connection and try again.",
      );
    } finally {
      setChecking(false);
    }
  };

  return (
    <main className="screen no-tabbar pad stack gap-lg" style={{ paddingTop: 'calc(var(--safe-top) + 64px)', minHeight: '100%' }}>
      <div className="stack center gap-sm">
        <img src="/images/logo.png" alt="" style={{ width: 96 }} />
        <span className="display-lg primary-dim-text">ThryvE</span>
      </div>
      <form className="stack gap-md card" onSubmit={submit}>
        <div className="row gap-sm">
          <Icon name="key" className="primary-text" />
          <h1 className="headline-md" style={{ margin: 0 }}>CONNECT THIS DEVICE</h1>
        </div>
        <p className="body-md muted" style={{ margin: 0 }}>
          Enter the Thryve API key once. It stays on this device and is sent with every request, like the iPhone app does.
        </p>
        <label className="stack gap-sm">
          <span className="section-label">API KEY</span>
          <input
            className="field"
            type="password"
            autoComplete="current-password"
            autoCapitalize="off"
            spellCheck={false}
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="X-API-Key"
            id="api-key"
          />
        </label>
        {error ? <p className="body-md error-text" style={{ margin: 0 }}>{error}</p> : null}
        <button className="btn btn-primary btn-block" type="submit" disabled={checking}>
          {checking ? <Spinner dark /> : 'CONNECT'}
        </button>
      </form>
    </main>
  );
}
