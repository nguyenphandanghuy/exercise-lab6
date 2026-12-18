# AGENTS.md — `mcp-server/`

Overrides root rules for the MCP v2 server and QA agent:
- Use `@modelcontextprotocol/server` with `zod/v4` and `server.registerTool(...)` (never legacy v1 `@modelcontextprotocol/sdk`).
- **Stdio discipline:** never call `console.log()` in `src/stdio.ts` or server tool code; send all logs strictly to `stderr` (`console.error`).
- **Streamable HTTP security:** bind strictly to `127.0.0.1` and reject disallowed `Origin` headers with HTTP `403`.
- **Agent loop safety:** enforce `stopWhen: isStepCount(20)` and `toolApproval` (`user-approval`) on mutating tools such as `applyPatch`.
- Verify with: `npm run typecheck`.