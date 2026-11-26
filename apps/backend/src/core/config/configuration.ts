export interface AppConfig {
  nodeEnv: string;
  port: number;
  mongodbUri: string;
  /** Production readiness — see core/auth/api-key.guard.ts. */
  apiKey: string;
  /** Story 13-01 — the admin web app's key, see core/auth/admin-key.guard.ts. */
  adminApiKey: string;
  /** IANA zone, e.g. Asia/Kolkata — see core/config/timezone.ts. */
  timezone: string;
}

/** Story 06-04 — Cloudflare R2 (S3-compatible), see .env.example. */
export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
}

/** PWA — Web Push (VAPID). Reminders are off until all three are set. */
export interface PushConfig {
  vapidPublicKey: string;
  vapidPrivateKey: string;
  vapidSubject: string;
}

export default (): { app: AppConfig; r2: R2Config; push: PushConfig } => ({
  app: {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    port: parseInt(process.env.PORT ?? '3000', 10),
    mongodbUri: process.env.MONGODB_URI ?? '',
    apiKey: process.env.API_KEY ?? '',
    adminApiKey: process.env.ADMIN_API_KEY ?? '',
    timezone: process.env.APP_TIMEZONE ?? '',
  },
  r2: {
    accountId: process.env.R2_ACCOUNT_ID ?? '',
    accessKeyId: process.env.R2_ACCESS_KEY_ID ?? '',
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? '',
    bucketName: process.env.R2_BUCKET_NAME ?? '',
  },
  push: {
    vapidPublicKey: process.env.VAPID_PUBLIC_KEY ?? '',
    vapidPrivateKey: process.env.VAPID_PRIVATE_KEY ?? '',
    vapidSubject: process.env.VAPID_SUBJECT ?? '',
  },
});
