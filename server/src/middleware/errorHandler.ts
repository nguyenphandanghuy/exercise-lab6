import type { ErrorRequestHandler } from 'express';
import multer from 'multer';
import { HttpError } from '../errors.js';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 400 : 400;
    res.status(status).json({ error: err.message, code: err.code });
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  console.error('[server error]', err);
  res.status(500).json({ error: 'Internal Server Error' });
};