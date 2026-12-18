import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { createLab6McpServer } from './serverFactory.js';

// Kỷ luật stdio: TUYỆT ĐỐI không gọi console.log(); mọi log đi qua stderr
console.error('[mcp-stdio] Starting uit-lab6-dev-mcp over stdio (2026-07-28 ready)');

try {
  serveStdio(() => createLab6McpServer());
} catch (err: unknown) {
  console.error('[mcp-stdio] Fatal error:', err);
  process.exit(1);
}