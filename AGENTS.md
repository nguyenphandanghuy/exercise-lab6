# AGENTS.md — UIT Lab 6 Monorepo

## Architecture & Package Layout
- This repository has **no root `package.json`**. Always run `npm` inside the target sub-package (or pass `--prefix <dir>`):
  - `client/`: Vite + React 19 + TypeScript strict + Zod + Firebase Modular SDK + Pusher.
  - `server/`: Express 5 + Mongoose 8 + Multer >= 2.3.0 + Firebase Admin + S3/R2 Presigner.
  - `mcp-server/`: MCP v2 SDK (`@modelcontextprotocol/server`, `zod/v4`) + AI SDK `ToolLoopAgent`.
- Localized `AGENTS.md` files inside sub-packages override this root contract when scopes differ.

## Security & Hygiene Boundaries
- **Secrets:** Never read, print, modify, or commit `.env` or service account JSON files. Only `.env.example` may be committed.
- **No Bundle Leaks:** Server storage secrets (`R2_SECRET_ACCESS_KEY`, `R2_ACCESS_KEY_ID`, `FIREBASE_SERVICE_ACCOUNT`, `CLOUDINARY_API_SECRET`) must never appear in `client/`.
- **Legacy Bans:** Do not introduce `ReactDOM.render`, HTML4 `<center>`, Node `form-data` in browser code, or Mongoose 5 connection flags (`useNewUrlParser`, `useUnifiedTopology`).

## Verification Commands
- Client: `npm --prefix client exec -- tsc -p tsconfig.app.json --noEmit`, `npm --prefix client run lint`, `npm --prefix client run test`, `npm --prefix client run build`, `npm --prefix client run test:e2e`
- Server: `npm --prefix server run typecheck`
- MCP Server: `npm --prefix mcp-server run typecheck`

## PR & Commit Guidelines
- Keep commits scoped by exercise/sprint (`feat(...)`, `fix(...)`, `ci(...)`).
- Include a bug-reproduction Vitest unit test for every logic fix before merging.
- Ensure all 4 CI gates (`tsc`, `ESLint`, `Vitest`, `Playwright E2E`) pass on GitHub Actions.