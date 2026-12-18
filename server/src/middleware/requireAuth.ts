import type { NextFunction, Request, Response } from 'express';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

function ensureFirebaseAdmin(): boolean {
  if (getApps().length > 0) {
    return true;
  }

  const serviceAccountRaw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (serviceAccountRaw) {
    try {
      const parsed = JSON.parse(serviceAccountRaw) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
        return false;
      }
      initializeApp({
        credential: cert({
          projectId: parsed.project_id,
          clientEmail: parsed.client_email,
          privateKey: parsed.private_key.replace(/\\n/g, '\n'),
        }),
      });
      return true;
    } catch {
      return false;
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (projectId) {
    initializeApp({ projectId });
    return true;
  }

  return false;
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: missing Firebase Bearer ID token' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: empty Bearer token' });
    return;
  }

  if (!ensureFirebaseAdmin()) {
    res.status(503).json({
      error: 'Chưa cấu hình FIREBASE_PROJECT_ID hoặc FIREBASE_SERVICE_ACCOUNT_JSON trong server/.env',
    });
    return;
  }

  try {
    const decoded = await getAuth().verifyIdToken(token);
    res.locals.authUid = decoded.uid;
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized: invalid or expired Firebase ID token' });
  }
}