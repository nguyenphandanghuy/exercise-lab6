import type { RequestHandler } from 'express';
import multer from 'multer';
import { HttpError } from '../errors.js';

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type AllowedImageMime = (typeof ALLOWED_IMAGE_TYPES)[number];
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

export function detectImageMime(buffer: Buffer): AllowedImageMime | null {
  // JPEG: FF D8 FF
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.mimetype)) {
      cb(new HttpError(400, 'Chỉ chấp nhận file ảnh JPEG, PNG hoặc WebP'));
      return;
    }
    cb(null, true);
  },
});

export const verifyImageMagicBytes: RequestHandler = (req, _res, next) => {
  const file = req.file;
  if (!file) {
    next(new HttpError(400, 'Thiếu file ảnh tải lên'));
    return;
  }

  const detectedMime = detectImageMime(file.buffer);
  if (!detectedMime || detectedMime !== file.mimetype) {
    next(
      new HttpError(
        400,
        'Chữ ký nhị phân (magic bytes) không khớp định dạng ảnh hợp lệ'
      )
    );
    return;
  }

  next();
};