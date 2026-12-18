import crypto from 'node:crypto';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { HttpError } from '../errors.js';
import type { AllowedImageMime } from '../middleware/upload.js';

const MAX_EXPIRES_IN_SECONDS = 300;

const MIME_TO_EXT: Record<AllowedImageMime, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export interface PresignResult {
  uploadUrl: string;
  objectKey: string;
  publicUrl: string;
  expiresIn: number;
  contentType: AllowedImageMime;
}

export async function createPresignedUploadUrl(params: {
  contentType: AllowedImageMime;
  uid: string;
  expiresIn?: number;
}): Promise<PresignResult> {
  const endpoint = process.env.R2_ENDPOINT;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET;
  const publicBaseUrl = process.env.R2_PUBLIC_BASE_URL;

  if (!endpoint || !accessKeyId || !secretAccessKey || !bucket || !publicBaseUrl) {
    throw new HttpError(
      503,
      'Chưa cấu hình đầy đủ biến môi trường storage (R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_BASE_URL)'
    );
  }

  const expiresIn = Math.min(params.expiresIn ?? MAX_EXPIRES_IN_SECONDS, MAX_EXPIRES_IN_SECONDS);
  const ext = MIME_TO_EXT[params.contentType];
  const objectKey = `uploads/${params.uid}/${Date.now()}-${crypto.randomUUID()}.${ext}`;

  const client = new S3Client({
    region: 'auto',
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
  });

  // Ràng buộc ContentType vào chữ ký mật mã của presigned URL
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    ContentType: params.contentType,
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn });
  const normalizedBase = publicBaseUrl.replace(/\/+$/, '');

  return {
    uploadUrl,
    objectKey,
    publicUrl: `${normalizedBase}/${objectKey}`,
    expiresIn,
    contentType: params.contentType,
  };
}