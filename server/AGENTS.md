# AGENTS.md — `server/`

Overrides root rules for the Express 5 + Mongoose 8 backend:
- Project uses ESM (`"type": "module"`): all relative TypeScript imports must end with `.js`.
- Rely on Express 5 native async promise rejection forwarding to `errorHandler`.
- Enforce `MONGODB_URI` (not deprecated flags), `multer >= 2.3.0`, `limits.fileSize <= 5MB`, and binary magic-byte validation.
- Media signing (`POST /api/v2/media/sign`) requires Firebase Bearer ID Token (`401`), Zod MIME/size check (`400`), and presigned PUT `expiresIn <= 300s`.
- Verify with: `npm run typecheck`.