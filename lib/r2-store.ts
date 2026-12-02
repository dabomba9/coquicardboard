/**
 * Cloudflare R2 storage — zero-egress alternative to Supabase Storage.
 * Used by lib/image-store.ts when R2 credentials are present; falls back
 * to Supabase Storage otherwise (local dev, pre-migration).
 *
 * Required env vars (server-only):
 *   R2_ACCOUNT_ID       — Cloudflare account ID
 *   R2_ACCESS_KEY_ID    — R2 API token access key
 *   R2_SECRET_ACCESS_KEY — R2 API token secret
 *   R2_BUCKET           — bucket name (default: card-images)
 *   R2_PUBLIC_URL       — public base URL, e.g. https://images.coquicardboard.com
 *                         (or the r2.dev URL if no custom domain yet)
 */
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

function env() {
  return {
    accountId: process.env.R2_ACCOUNT_ID,
    accessKey: process.env.R2_ACCESS_KEY_ID,
    secretKey: process.env.R2_SECRET_ACCESS_KEY,
    bucket: process.env.R2_BUCKET ?? "card-images",
    publicUrl: (process.env.R2_PUBLIC_URL ?? "").replace(/\/$/, ""),
  };
}

export function r2Configured(): boolean {
  const { accountId, accessKey, secretKey, publicUrl } = env();
  return !!(accountId && accessKey && secretKey && publicUrl);
}

function makeClient(): S3Client {
  const { accountId, accessKey, secretKey } = env();
  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: accessKey!, secretAccessKey: secretKey! },
  });
}

/**
 * Upload a buffer to R2 and return its public URL, or null on failure.
 * `path` is the object key, e.g. "cards/{id}.jpg".
 */
export async function uploadToR2(
  path: string,
  buf: Buffer,
  contentType: string
): Promise<string | null> {
  const { bucket, publicUrl } = env();
  if (!r2Configured()) return null;
  try {
    await makeClient().send(
      new PutObjectCommand({ Bucket: bucket, Key: path, Body: buf, ContentType: contentType })
    );
    return `${publicUrl}/${path}`;
  } catch {
    return null;
  }
}
