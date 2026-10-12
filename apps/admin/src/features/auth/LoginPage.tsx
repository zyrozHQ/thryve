import { useState, type FormEvent } from 'react';
import { ApiError } from '@/core/api/client';
import { useAuth } from '@/core/auth/AuthContext';
import { INSTANCES, instanceLabel } from '@/core/instance/instances';
import { verifyAdminKey } from './api';

type Status = 'idle' | 'checking' | 'wrong-key' | 'no-admin-api' | 'error';

export function LoginPage() {
  const { instance, signIn, switchInstance } = useAuth();
  const [key, setKey] = useState('');
  const [status, setStatus] = useState<Status>('idle');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = key.trim();
    if (!trimmed) return;
    setStatus('checking');
    try {
      await verifyAdminKey(trimmed);
      signIn(trimmed);
    } catch (error) {
      const code = error instanceof ApiError ? error.status : 0;
      setStatus(code === 401 ? 'wrong-key' : code === 404 ? 'no-admin-api' : 'error');
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 rounded-xl bg-white p-6 shadow-sm ring-1 ring-zinc-200">
        <h1 className="text-xl font-semibold">Thryve Admin</h1>
        <fieldset role="radiogroup" aria-label="Instance" className="space-y-1">
          <legend className="text-sm font-medium">Instance</legend>
          <div className="flex gap-4">
            {INSTANCES.map((option) => (
              <label key={option.id} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="instance"
                  value={option.id}
                  checked={instance === option.id}
                  onChange={() => {
                    switchInstance(option.id);
                    setStatus('idle');
                  }}
                />
                {option.label}
              </label>
            ))}
          </div>
          {instance === 'production' && (
            <p className="text-xs text-red-700">Changes made here go to the live app.</p>
          )}
        </fieldset>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Admin key</span>
          <input
            type="password"
            autoComplete="off"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 focus:border-zinc-900 focus:outline-none"
          />
        </label>
        {status === 'wrong-key' && <p role="alert" className="text-sm text-red-600">That admin key isn't right.</p>}
        {status === 'no-admin-api' && (
          <p role="alert" className="text-sm text-red-600">
            {instanceLabel(instance)} doesn't have the admin API yet — deploy the backend first.
          </p>
        )}
        {status === 'error' && <p role="alert" className="text-sm text-red-600">Couldn't reach the server. Try again.</p>}
        <button
          type="submit"
          disabled={status === 'checking' || !key.trim()}
          className="w-full rounded-lg bg-zinc-900 px-3 py-2 font-medium text-white disabled:opacity-50"
        >
          {status === 'checking' ? 'Checking…' : 'Sign in'}
        </button>
        <p className="text-xs text-zinc-500">Kept in this tab only — closing it signs you out.</p>
      </form>
    </main>
  );
}
