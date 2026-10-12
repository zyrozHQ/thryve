import { MediaUrlValidator } from './media-url.validator';

function response(status: number, contentType?: string): Response {
  return new Response(null, { status, headers: contentType ? { 'Content-Type': contentType } : {} });
}

/**
 * Story 13-03 — a media URL must be https, reachable, and the right kind of
 * file (`image/*` for images, `video/mp4` for videos), because iOS loads them
 * directly. Only HEAD / a 1-byte GET is ever sent.
 */
describe('MediaUrlValidator', () => {
  const validator = new MediaUrlValidator();
  let fetchMock: jest.Mock;

  beforeEach(() => {
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it('accepts a reachable https image', async () => {
    fetchMock.mockResolvedValue(response(200, 'image/png'));
    await expect(validator.check('https://cdn.example.com/a.png', 'image')).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith('https://cdn.example.com/a.png', expect.objectContaining({ method: 'HEAD' }));
  });

  it('accepts a reachable https MP4', async () => {
    fetchMock.mockResolvedValue(response(200, 'video/mp4'));
    await expect(validator.check('https://cdn.example.com/a.mp4', 'video')).resolves.toEqual({ ok: true });
  });

  it('rejects plain http without making a request', async () => {
    await expect(validator.check('http://cdn.example.com/a.png', 'image')).resolves.toMatchObject({ ok: false, reason: 'not_https' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects something that is not a URL', async () => {
    await expect(validator.check('not a url', 'image')).resolves.toMatchObject({ ok: false, reason: 'invalid_url' });
  });

  it('rejects the wrong content type', async () => {
    fetchMock.mockResolvedValue(response(200, 'text/html; charset=utf-8'));
    const result = await validator.check('https://www.youtube.com/watch?v=x', 'video');
    expect(result).toMatchObject({ ok: false, reason: 'wrong_type' });
    expect(result.ok === false && result.message).toContain('text/html');
  });

  it("doesn't accept a non-MP4 video", async () => {
    fetchMock.mockResolvedValue(response(200, 'video/webm'));
    await expect(validator.check('https://cdn.example.com/a.webm', 'video')).resolves.toMatchObject({ reason: 'wrong_type' });
  });

  it('falls back to a 1-byte GET when HEAD is refused', async () => {
    fetchMock.mockResolvedValueOnce(response(405)).mockResolvedValueOnce(response(206, 'image/jpeg'));
    await expect(validator.check('https://cdn.example.com/a.jpg', 'image')).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://cdn.example.com/a.jpg',
      expect.objectContaining({ method: 'GET', headers: { Range: 'bytes=0-0' } }),
    );
  });

  it('reports an unreachable URL', async () => {
    fetchMock.mockResolvedValue(response(404));
    await expect(validator.check('https://cdn.example.com/gone.png', 'image')).resolves.toMatchObject({ reason: 'unreachable' });
  });

  it('reports a network failure as unreachable', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    await expect(validator.check('https://nowhere.invalid/a.png', 'image')).resolves.toMatchObject({ reason: 'unreachable' });
  });

  it('reports a timeout', async () => {
    fetchMock.mockRejectedValue(new DOMException('The operation was aborted due to timeout', 'TimeoutError'));
    await expect(validator.check('https://slow.example.com/a.png', 'image')).resolves.toMatchObject({ reason: 'timeout' });
  });
});
