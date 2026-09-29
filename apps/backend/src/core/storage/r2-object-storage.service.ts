import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { ObjectStorageService } from './object-storage.service';

const UPLOAD_URL_TTL_SECONDS = 300;
/** Long enough for a screen to load and cache its images; a fresh URL is
 * minted on every API read anyway. */
const DOWNLOAD_URL_TTL_SECONDS = 3600;

/**
 * Cloudflare R2 is S3-compatible — the AWS SDK's `S3Client` (and its
 * presigner) work as-is against R2's endpoint
 * (`https://<account_id>.r2.cloudflarestorage.com`, `region: 'auto'`), no
 * R2-specific SDK needed.
 */
@Injectable()
export class R2ObjectStorageService extends ObjectStorageService {
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor(config: ConfigService) {
    super();
    this.bucket = config.get<string>('r2.bucketName')!;
    this.client = new S3Client({
      region: 'auto',
      endpoint: `https://${config.get<string>('r2.accountId')}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.get<string>('r2.accessKeyId')!,
        secretAccessKey: config.get<string>('r2.secretAccessKey')!,
      },
    });
  }

  async createUploadUrl(keyPrefix: string, contentType: string): Promise<{ key: string; uploadUrl: string }> {
    const key = `${keyPrefix}/${randomUUID()}`;
    const command = new PutObjectCommand({ Bucket: this.bucket, Key: key, ContentType: contentType });
    const uploadUrl = await getSignedUrl(this.client, command, { expiresIn: UPLOAD_URL_TTL_SECONDS });
    return { key, uploadUrl };
  }

  async confirmUpload(key: string): Promise<{ size: number }> {
    const head = await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }));
    return { size: head.ContentLength ?? 0 };
  }

  async createDownloadUrl(key: string): Promise<string> {
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: key });
    return getSignedUrl(this.client, command, { expiresIn: DOWNLOAD_URL_TTL_SECONDS });
  }

  async delete(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}
