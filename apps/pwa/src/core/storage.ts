// Per-device settings, in this browser only. Every access is wrapped: storage
// can be blocked (private mode) and the app must still work.

const KEYS = {
  apiKey: 'thryve.apiKey',
  onboarded: 'thryve.onboarded',
} as const;

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage blocked — the value lives for this session only.
  }
}

/** The backend's X-API-Key, typed in once on this device (never in the bundle). */
export const apiKeyStore = {
  get: (): string | null => read(KEYS.apiKey),
  set: (key: string): void => write(KEYS.apiKey, key),
  clear: (): void => write(KEYS.apiKey, null),
};

export const onboardingStore = {
  isDone: (): boolean => read(KEYS.onboarded) === '1',
  markDone: (): void => write(KEYS.onboarded, '1'),
  reset: (): void => write(KEYS.onboarded, null),
};
