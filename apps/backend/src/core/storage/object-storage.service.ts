/**
 * Presigned-URL object storage — first introduced for Story 06-04's selfie
 * upload, generalized here once Story 09-01's avatar upload needed the
 * exact same capability (mint a key + upload URL, verify the upload
 * actually landed, delete on replace). `keyPrefix` (e.g. `'selfies'`,
 * `'avatars'`) namespaces each feature's objects within the one bucket.
 *
 * Abstracted behind this class (not called directly as
 * `R2ObjectStorageService`) so e2e specs can `overrideProvider` it with an
 * in-memory fake — the automated suite never touches real Cloudflare R2,
 * the same philosophy as this repo's `mongodb-memory-server` usage.
 */
export abstract class ObjectStorageService {
  /** Mints a fresh `<keyPrefix>/<uuid>` object key and a short-lived
   * presigned PUT URL bound to `contentType` (the client must send that
   * exact `Content-Type` header on the PUT, or R2 rejects the signature). */
  abstract createUploadUrl(keyPrefix: string, contentType: string): Promise<{ key: string; uploadUrl: string }>;

  /** Confirms `key` actually landed in the bucket (`HeadObject`) — the
   * client's "I uploaded it" claim is never trusted on its own — returning
   * its byte size for the caller's own post-hoc size check (a simple
   * presigned PUT URL can't enforce a max size up front the way a
   * presigned POST policy could). Throws if the object doesn't exist. */
  abstract confirmUpload(key: string): Promise<{ size: number }>;

  /** The bucket is private — objects are only readable through a
   * short-lived presigned GET URL, minted on every read. Callers store the
   * object key, never a URL (a stored signed URL would stop working once
   * it expires). */
  abstract createDownloadUrl(key: string): Promise<string>;

  abstract delete(key: string): Promise<void>;
}
