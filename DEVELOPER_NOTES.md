You are my codebase analyst. Create a precise, navigable “Repo Map” and “API Contract” for this project.

Deliverables (one markdown file):
1) Repo Map
   - Directory tree (depth 3)
   - For each key file: 1–2 line purpose
2) Runtime Overview
   - How the server boots, middleware order, routers mounted
   - How App Bridge auth flows through `requireSessionToken`
3) API Contract (backend)
   - Every route under `/api/*` and `/apps/*` with method, params, response shape
   - Note which are protected by `requireSessionToken` and which rely on `resolveShop`
4) Frontend Data Flow
   - Which hooks hit which endpoints (e.g., `useManualMessages` → `/api/manual/*`)
   - Important components and their props (ManualMessages page, TemplateEditorModal)
5) Config
   - Required env vars (frontend & backend)
6) Known Issues / TODOs
   - Any mismatches between frontend driver paths and backend routes
   - Any tech-debt hotspots

Read the entire repo and produce a single `DOCS.md` in this format, keeping it concise and accurate.
