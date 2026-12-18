import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { errorHandler } from './middleware/errorHandler.js';
import { requireAuth } from './middleware/requireAuth.js';
import { avatarUpload, verifyImageMagicBytes } from './middleware/upload.js';
import { Post } from './models/Post.js';
import {
  ALLOWED_IMAGE_TYPES,
  hasR2Config,
  MAX_IMAGE_BYTES,
  signEvidenceUpload,
} from './services/r2Sign.js';

const signMediaSchema = z.object({
  contentType: z.enum(ALLOWED_IMAGE_TYPES),
  sizeBytes: z.number().int().positive().max(MAX_IMAGE_BYTES, 'Dung lượng file tối đa 5MB'),
});

const createPostSchema = z.object({
  caption: z.string().trim().min(3, 'Nội dung bài viết tối thiểu 3 ký tự').max(2000),
  mediaUrl: z
    .string()
    .trim()
    .refine((value) => {
      try {
        return new URL(value).protocol === 'https:';
      } catch {
        return false;
      }
    }, 'mediaUrl phải là địa chỉ HTTPS hợp lệ'),
});

export const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'uit-lab6-server' });
});

// Express 5 tự bắt promise rejection từ async handler chuyển tới errorHandler
app.get('/api/v2/posts', async (_req, res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({ error: 'Chưa kết nối MongoDB (điền MONGODB_URI trong server/.env)' });
    return;
  }
  const posts = await Post.find().sort({ createdAt: -1 }).limit(50).lean();
  res.json({ data: posts });
});

app.post('/api/v2/posts', requireAuth, async (req, res) => {
  const parsed = createPostSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Payload bài viết không hợp lệ',
    });
    return;
  }

  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({ error: 'Chưa kết nối MongoDB (điền MONGODB_URI trong server/.env)' });
    return;
  }

  const authorUid = String(res.locals.authUid ?? '');
  const created = await Post.create({
    authorUid,
    mediaUrl: parsed.data.mediaUrl,
    caption: parsed.data.caption,
  });

  res.status(201).json({ data: created });
});

app.post('/api/v2/media/sign', requireAuth, async (req, res) => {
  const parsed = signMediaSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'MIME type hoặc kích thước file không hợp lệ',
    });
    return;
  }

  if (!hasR2Config()) {
    res.status(503).json({
      error: 'Chưa cấu hình biến môi trường R2_* trong server/.env',
    });
    return;
  }

  const uid = String(res.locals.authUid ?? 'anon');
  const signed = await signEvidenceUpload({
    uid,
    contentType: parsed.data.contentType,
    sizeBytes: parsed.data.sizeBytes,
  });

  res.status(200).json(signed);
});

// Proxy avatar nhỏ trong RAM có Multer >= 2.3.0, giới hạn 5MB và kiểm tra magic bytes
app.post(
  '/api/v2/avatars/validate',
  avatarUpload.single('avatar'),
  verifyImageMagicBytes,
  (req, res) => {
    const file = req.file;
    res.status(200).json({
      ok: true,
      mimeType: file?.mimetype,
      size: file?.size,
    });
  }
);

app.use(errorHandler);