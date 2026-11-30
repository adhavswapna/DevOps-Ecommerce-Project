import { Client } from "minio";

// Internal Kubernetes MinIO connection
const MINIO_ENDPOINT = process.env.MINIO_ENDPOINT || "minio";
const MINIO_PORT = Number(process.env.MINIO_PORT) || 9000;

// Credentials from Kubernetes Secret
const MINIO_ACCESS_KEY = process.env.MINIO_ACCESS_KEY;
const MINIO_SECRET_KEY = process.env.MINIO_SECRET_KEY;

// Browser-accessible MinIO address
const MINIO_PUBLIC_ENDPOINT = process.env.MINIO_PUBLIC_ENDPOINT;
const MINIO_PUBLIC_PORT = process.env.MINIO_PUBLIC_PORT || "30900";

if (!MINIO_ACCESS_KEY || !MINIO_SECRET_KEY) {
  throw new Error("MinIO credentials are missing");
}

if (!MINIO_PUBLIC_ENDPOINT) {
  throw new Error("MINIO_PUBLIC_ENDPOINT is missing");
}

export const minioClient = new Client({
  endPoint: MINIO_ENDPOINT,
  port: MINIO_PORT,
  useSSL: false,
  accessKey: MINIO_ACCESS_KEY,
  secretKey: MINIO_SECRET_KEY,
});

// Bucket name
export const BUCKET_NAME = "products";

/**
 * Initialize bucket and public read access
 */
export async function initMinio() {
  const exists = await minioClient.bucketExists(BUCKET_NAME);

  if (!exists) {
    await minioClient.makeBucket(BUCKET_NAME);
    console.log("Bucket created:", BUCKET_NAME);
  }

  const policy = {
    Version: "2012-10-17",
    Statement: [
      {
        Effect: "Allow",
        Principal: { AWS: ["*"] },
        Action: ["s3:GetObject"],
        Resource: [`arn:aws:s3:::${BUCKET_NAME}/*`],
      },
    ],
  };

  await minioClient.setBucketPolicy(
    BUCKET_NAME,
    JSON.stringify(policy)
  );

  console.log("MinIO initialized:", BUCKET_NAME);
}

/**
 * Upload product image
 */
export async function uploadProductImage(
  fileName: string,
  buffer: Buffer,
  mimeType: string
) {
  await minioClient.putObject(
    BUCKET_NAME,
    fileName,
    buffer,
    buffer.length,
    {
      "Content-Type": mimeType,
    }
  );

  console.log("Uploaded:", fileName);

  return getProductImageUrl(fileName);
}

/**
 * Generate browser-accessible image URL
 */
export function getProductImageUrl(fileName: string): string {
  return `http://${MINIO_PUBLIC_ENDPOINT}:${MINIO_PUBLIC_PORT}/${BUCKET_NAME}/${encodeURIComponent(fileName)}`;
}
