import { apiGet } from '@/core/api/client';

/** Checks a key against `GET /admin/ping` — resolves on 200, throws
 * `ApiError` (status 401 for a wrong key) otherwise. */
export async function verifyAdminKey(adminKey: string): Promise<void> {
  await apiGet<{ status: 'ok' }>('/admin/ping', { adminKey });
}
