import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';

const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = process.env.LAB6_REPO_ROOT
  ? path.resolve(process.env.LAB6_REPO_ROOT)
  : path.resolve(CURRENT_DIR, '..', '..');

const BLOCKED_SEGMENTS = new Set(['node_modules', '.git']);

function resolveSafeRepoPath(relativePath: string): { ok: true; fullPath: string; relPath: string } | { ok: false; reason: string } {
  const cleaned = relativePath.trim();
  if (!cleaned) {
    return { ok: false, reason: 'Đường dẫn file không được để trống.' };
  }

  const fullPath = path.resolve(REPO_ROOT, cleaned);
  const relPath = path.relative(REPO_ROOT, fullPath);

  if (relPath.startsWith('..') || path.isAbsolute(relPath)) {
    return { ok: false, reason: 'Từ chối truy cập ngoài phạm vi repository.' };
  }

  const parts = relPath.split(path.sep);
  const baseName = parts[parts.length - 1] ?? '';

  if (parts.some((seg) => BLOCKED_SEGMENTS.has(seg))) {
    return { ok: false, reason: 'Không được đọc bên trong node_modules hoặc .git.' };
  }

  if (baseName === '.env' || (baseName.startsWith('.env.') && baseName !== '.env.example')) {
    return { ok: false, reason: 'Từ chối đọc file chứa biến môi trường bí mật (.env).' };
  }

  return { ok: true, fullPath, relPath: relPath.replace(/\\/g, '/') };
}

const HygieneFindingSchema = z.object({
  rule: z.string(),
  severity: z.enum(['error', 'warning']),
  message: z.string(),
});

const AuditOutputSchema = z.object({
  file: z.string(),
  passed: z.boolean(),
  issueCount: z.number().int().nonnegative(),
  findings: z.array(HygieneFindingSchema),
});

const InspectOutputSchema = z.object({
  file: z.string(),
  lineCount: z.number().int().nonnegative(),
  preview: z.string(),
});

function errorFrame(text: string) {
  return {
    isError: true as const,
    content: [{ type: 'text' as const, text }],
  };
}

export function createLab6McpServer(): McpServer {
  const server = new McpServer({
    name: 'uit-lab6-dev-mcp',
    version: '1.0.0',
  });

  server.registerTool(
    'inspect_project_file',
    {
      description:
        'Đọc nội dung file mã nguồn an toàn bên trong repository Lab 6 (tự chặn path traversal và file .env).',
      inputSchema: z.object({
        relativePath: z
          .string()
          .min(1)
          .describe('Đường dẫn tương đối từ thư mục gốc repo, ví dụ: client/src/App.tsx'),
        maxLines: z
          .number()
          .int()
          .min(1)
          .max(400)
          .optional()
          .describe('Số dòng tối đa trả về (mặc định 120)'),
      }),
      outputSchema: InspectOutputSchema,
    },
    async ({ relativePath, maxLines }) => {
      const target = resolveSafeRepoPath(relativePath);
      if (!target.ok) {
        return errorFrame(target.reason);
      }

      try {
        const raw = await readFile(target.fullPath, 'utf8');
        const lines = raw.split(/\r?\n/);
        const limit = maxLines ?? 120;
        const preview = lines.slice(0, limit).join('\n');
        const result = {
          file: target.relPath,
          lineCount: lines.length,
          preview,
        };

        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
          structuredContent: result,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Không thể đọc file';
        return errorFrame(`Không tìm thấy hoặc không đọc được '${target.relPath}': ${msg}`);
      }
    }
  );

  server.registerTool(
    'audit_component_hygiene',
    {
      description:
        'Kiểm tra nhanh một file TypeScript/TSX trong Lab 6 để phát hiện anti-pattern cũ (ReactDOM.render, thẻ center, form-data, console.log, lộ biến secret).',
      inputSchema: z.object({
        relativePath: z
          .string()
          .min(1)
          .describe('Đường dẫn tương đối từ gốc repo, ví dụ: client/src/components/ImageUpload.tsx'),
      }),
      outputSchema: AuditOutputSchema,
    },
    async ({ relativePath }) => {
      const target = resolveSafeRepoPath(relativePath);
      if (!target.ok) {
        return errorFrame(target.reason);
      }

      try {
        const content = await readFile(target.fullPath, 'utf8');
        const findings: Array<z.infer<typeof HygieneFindingSchema>> = [];

        if (content.includes('ReactDOM.render')) {
          findings.push({
            rule: 'no-legacy-reactdom-render',
            severity: 'error',
            message: 'Phát hiện ReactDOM.render đã lỗi thời; hãy dùng createRoot từ react-dom/client.',
          });
        }
        if (/<center\b/i.test(content)) {
          findings.push({
            rule: 'no-obsolete-center-tag',
            severity: 'error',
            message: 'Phát hiện thẻ HTML4 <center>; hãy dùng CSS layout chuẩn WCAG.',
          });
        }
        if (/['"]form-data['"]/.test(content)) {
          findings.push({
            rule: 'no-node-form-data-in-client',
            severity: 'error',
            message: 'Phát hiện import gói Node form-data; hãy dùng native FormData của trình duyệt.',
          });
        }
        if (/\bconsole\.log\s*\(/.test(content)) {
          findings.push({
            rule: 'no-console-log',
            severity: 'warning',
            message: 'Phát hiện console.log; hãy dọn log debug hoặc ghi ra stderr đối với MCP stdio.',
          });
        }
        if (/R2_SECRET_ACCESS_KEY|FIREBASE_SERVICE_ACCOUNT|CLOUDINARY_API_SECRET/.test(content)) {
          findings.push({
            rule: 'no-server-secret-reference',
            severity: 'error',
            message: 'Phát hiện tham chiếu khóa bí mật server bên trong file đang kiểm tra.',
          });
        }

        const result = {
          file: target.relPath,
          passed: findings.every((item) => item.severity !== 'error'),
          issueCount: findings.length,
          findings,
        };

        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
          structuredContent: result,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Lỗi đọc file';
        return errorFrame(`Không thể audit '${target.relPath}': ${msg}`);
      }
    }
  );

  return server;
}