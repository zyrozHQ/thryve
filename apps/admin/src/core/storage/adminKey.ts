import { isInstance, type Instance } from '@/core/instance/instances';

// Story 13-02 — admin keys live in this browser tab only, so they're gone
// when the tab closes. Each instance keeps its own key, and the chosen
// instance is remembered alongside. Storage can throw (private mode, blocked
// site data), so every access is guarded.
const KEY_PREFIX = 'thryve.adminKey.';
const INSTANCE_KEY = 'thryve.adminInstance';

function read(name: string): string | null {
  try {
    return sessionStorage.getItem(name);
  } catch {
    return null;
  }
}

function write(name: string, value: string | null): void {
  try {
    if (value === null) sessionStorage.removeItem(name);
    else sessionStorage.setItem(name, value);
  } catch {
    // Not persisted — it still works until the page reloads.
  }
}

export function readAdminKey(instance: Instance): string | null {
  return read(KEY_PREFIX + instance);
}

export function saveAdminKey(instance: Instance, key: string): void {
  write(KEY_PREFIX + instance, key);
}

export function clearAdminKey(instance: Instance): void {
  write(KEY_PREFIX + instance, null);
}

export function readInstance(): Instance {
  const stored = read(INSTANCE_KEY);
  return isInstance(stored) ? stored : 'local';
}

export function saveInstance(instance: Instance): void {
  write(INSTANCE_KEY, instance);
}
