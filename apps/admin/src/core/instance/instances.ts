// Which backend the admin works against. Each one is reached through its own
// Vite dev-proxy prefix (see vite.config.ts), so the backend needs no CORS.
export type Instance = 'local' | 'production';

export const INSTANCES: { id: Instance; label: string }[] = [
  { id: 'local', label: 'Local' },
  { id: 'production', label: 'Production' },
];

export function instanceLabel(instance: Instance): string {
  return INSTANCES.find((i) => i.id === instance)?.label ?? instance;
}

export function isInstance(value: unknown): value is Instance {
  return INSTANCES.some((i) => i.id === value);
}

/** The proxied API root for an instance, e.g. `/instance/production/api`. */
export function apiBase(instance: Instance): string {
  return `/instance/${instance}/api`;
}
