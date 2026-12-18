import cors from 'cors';
import express from 'express';
import { errorHandler } from './middleware/errorHandler.js';
import { avatarUpload, verifyImageMagicBytes } from './middleware/upload.js';
import { Post } from './models/Post.js';

export const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'uit-lab6-server' });
});

// Express 5 tự bắt promise rejection từ async handler chuyển tới errorHandler
app.get('/api/v2/posts', async (_req, res) => {
  const posts = await Post.find().sort({ createdAt: -1 }).limit(50).lean();
  res.json({ data: posts });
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