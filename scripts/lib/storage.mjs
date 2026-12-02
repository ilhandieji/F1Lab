import { HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { requireEnv } from "./args.mjs";

/**
 * Object storage adapter (Arvan S3) for scripts. Credentials come from ARVAN_* in .env
 * and are never used by the website itself.
 *
 * @typedef {{ key: string, body: Buffer | Uint8Array | import("node:stream").Readable,
 *   contentType: string, cacheControl?: string }} PutInput
 * @typedef {{ put(input: PutInput): Promise<void>, exists(key: string): Promise<boolean>,
 *   publicUrl(key: string): string | null }} StorageProvider
 *
 * @returns {StorageProvider}
 */
export function createArvanStorage() {
  const bucket = requireEnv("ARVAN_BUCKET");
  const s3 = new S3Client({
    region: requireEnv("ARVAN_REGION"),
    endpoint: requireEnv("ARVAN_ENDPOINT"),
    credentials: {
      accessKeyId: requireEnv("ARVAN_ACCESS_KEY_ID"),
      secretAccessKey: requireEnv("ARVAN_SECRET_ACCESS_KEY"),
    },
    forcePathStyle: true,
  });
  const publicBase = process.env.NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL?.trim().replace(/\/+$/, "") || null;

  return {
    async put({ key, body, contentType, cacheControl = "public, max-age=86400" }) {
      await s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: body,
          ContentType: contentType,
          CacheControl: cacheControl,
          ACL: "public-read",
        }),
      );
    },
    async exists(key) {
      try {
        await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
        return true;
      } catch (error) {
        if (error?.$metadata?.httpStatusCode === 404 || error?.name === "NotFound") return false;
        throw error;
      }
    },
    publicUrl(key) {
      return publicBase ? `${publicBase}/${key.replace(/^\/+/, "")}` : null;
    },
  };
}
