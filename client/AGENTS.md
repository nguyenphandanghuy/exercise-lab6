# AGENTS.md — `client/`

Overrides root rules for the React 19 frontend:
- Mount with `createRoot` from `react-dom/client` (`src/main.tsx`).
- Accessibility (WCAG 2.2 AA): use semantic `<dialog>`, `<label htmlFor={id}>` via `useId()`, native form `onSubmit`, and `<button aria-pressed aria-label>` for interactive actions.
- Use native browser `FormData` (never import Node `form-data`).
- Deduplicate incoming Pusher delta payloads by `_id`, and always run `channel.unbind_all()` + `pusher.disconnect()` in `useEffect` cleanup.
- Verify with:
  1. `npx tsc -p tsconfig.app.json --noEmit`
  2. `npm run lint`
  3. `npm run test`
  4. `npm run build`
  5. `npm run test:e2e`