import type { NextFunction, Request, Response } from 'express';
import { createMcpExpressApp } from '@modelcontextprotocol/express';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { createLab6McpServer } from './serverFactory.js';

const HOST = '127.0.0.1';
const PORT = Number(process.env.MCP_PORT ?? 4100);
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

function enforceLocalOrigin(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  if (!origin) {
    next();
    return;
  }

  try {
    const parsed = new URL(origin);
    if (!LOCAL_HOSTS.has(parsed.hostname)) {
      res.status(403).json({ error: `Forbidden: disallowed Origin '${origin}'` });
      return;
    }
    next();
  } catch {
    res.status(403).json({ error: `Forbidden: malformed Origin '${origin}'` });
  }
}

const app = createMcpExpressApp({ host: HOST });
const mcpHandler = createMcpHandler(() => createLab6McpServer());
const nodeHandler = toNodeHandler(mcpHandler);

app.use('/mcp', enforceLocalOrigin);
app.all('/mcp', (req, res) => {
  void nodeHandler(req, res, req.body);
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'uit-lab6-dev-mcp', transport: 'streamable-http' });
});

app.listen(PORT, HOST, () => {
  console.error(`[mcp-http] Listening strictly on http://${HOST}:${PORT}/mcp`);
});