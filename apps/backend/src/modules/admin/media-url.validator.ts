import { Injectable } from '@nestjs/common';

export type MediaKind = 'image' | 'video';

export type MediaUrlProblem = 'invalid_url' | 'not_https' | 'unreachable' | 'timeout' | 'wrong_type';

export type MediaUrlCheck = { ok: true } | { ok: false; reason: MediaUrlProblem; message: string };

const TIMEOUT_MS = 5000;

/**
 * Story 13-03 — iOS loads exercise images and plays videos straight from
 * their URLs, so an admin-entered URL must be https, reachable, and the
 * right kind of file: `image/*`, or `video/mp4` (no YouTube or web pages).
 * Only a HEAD, or a 1-byte ranged GET when HEAD is refused, is ever sent;
 * nothing is downloaded or stored. A redirect to a valid file is accepted.
 */
@Injectable()
export class MediaUrlValidator {
  async check(url: string, kind: MediaKind): Promise<MediaUrlCheck> {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return { ok: false, reason: 'invalid_url', message: 'Not a valid URL' };
    }
    if (parsed.protocol !== 'https:') {
      return { ok: false, reason: 'not_https', message: 'Must be an https URL' };
    }

    let response: Response;
    try {
      response = await this.request(url);
    } catch (error) {
      // AbortSignal.timeout rejects with a DOMException, which isn't always
      // `instanceof Error` across realms — so check the name only.
      return (error as { name?: string } | null)?.name === 'TimeoutError'
        ? { ok: false, reason: 'timeout', message: `No answer within ${TIMEOUT_MS / 1000} s` }
        : { ok: false, reason: 'unreachable', message: "Couldn't reach this URL" };
    }
    if (!response.ok) {
      return { ok: false, reason: 'unreachable', message: `The server answered ${response.status}` };
    }

    const contentType = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    const matches = kind === 'image' ? contentType.startsWith('image/') : contentType === 'video/mp4';
    if (!matches) {
      const expected = kind === 'image' ? 'Not an image' : 'Not an MP4 video';
      return { ok: false, reason: 'wrong_type', message: `${expected} (got ${contentType || 'no content type'})` };
    }
    return { ok: true };
  }

  /** HEAD first; some CDNs refuse it, so fall back to a 1-byte GET. */
  private async request(url: string): Promise<Response> {
    const head = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (head.ok) return head;

    const get = await fetch(url, {
      method: 'GET',
      headers: { Range: 'bytes=0-0' },
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    await get.body?.cancel();
    return get;
  }
}
