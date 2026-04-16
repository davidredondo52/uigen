# UIGen — Claude Code Guide

AI-powered React component generator with live preview.

## Development

```bash
npm run dev       # Start dev server (http://localhost:3000)
npm run build     # Production build
npm run test      # Run tests (vitest)
npm run setup     # Install deps + generate Prisma client + run migrations
npm run db:reset  # Reset database
```

## Architecture

### Virtual File System
The generated components live in an **in-memory** `VirtualFileSystem` (`src/lib/file-system.ts`) — nothing is written to disk. The FS is serialized to JSON and stored in `Project.data` (SQLite) for persistence.

### AI Generation Flow
`POST /api/chat` (`src/app/api/chat/route.ts`):
1. Receives messages + serialized VFS + optional projectId
2. Streams responses via Vercel AI SDK (`streamText`)
3. Claude uses two tools: `str_replace_editor` and `file_manager` to create/edit files in the VFS
4. On finish: saves messages + VFS snapshot to DB (only for authenticated users)

### Key Directories
- `src/app/` — Next.js App Router pages and API routes
- `src/components/chat/` — Chat UI (ChatInterface, MessageList, MessageInput, MarkdownRenderer)
- `src/components/editor/` — Code editor (Monaco) and FileTree
- `src/components/preview/PreviewFrame.tsx` — Live preview iframe
- `src/lib/contexts/` — React contexts: file-system-context, chat-context
- `src/lib/tools/` — AI tools: file-manager, str-replace
- `src/lib/prompts/` — System prompt for generation (`generation.tsx`)
- `src/actions/` — Server actions (create/get projects)

### Auth
JWT-based, stored in cookies (`src/lib/auth.ts`). Anonymous users are tracked via `src/lib/anon-work-tracker.ts` — their projects are not persisted.

### Database
Prisma + SQLite (`prisma/dev.db`). Two models:
- `User` — email + bcrypt password
- `Project` — name, optional userId, messages (JSON string), data (JSON string with VFS snapshot)

## Tech Stack
- Next.js 15 (App Router, Turbopack)
- React 19 / TypeScript
- Tailwind CSS v4
- Prisma 6 + SQLite
- Anthropic Claude via `@ai-sdk/anthropic` + Vercel AI SDK
- Monaco Editor (`@monaco-editor/react`)
- Vitest + Testing Library

## Component Generation Prompt

The generation system uses `src/lib/prompts/generation.tsx` to guide Claude in creating components. The prompt emphasizes:

### Design Philosophy (April 15, 2026 Update)
- **Original & Creative Design** — NOT generic Tailwind components
- **Distinctive Visual Identity** — Each component should feel handcrafted and unique
- Rejection of default UI kit aesthetics in favor of curated, memorable designs

### Key Design Directives
**Typography**: Bold, unexpected choices; mix weights and spacing creatively for personality

**Color Strategy**: Sophisticated palettes avoiding default Tailwind colors; gradients, monochromatic schemes, unusual color pairings

**Layout**: Asymmetrical compositions, overlapping elements, organic shapes, negative space as design element

**Visual Effects**: Memorable hover states, subtle animations (floating, scale, blur), layering and depth through shadows

**Design Moments**: Create unexpected visual choices; balance minimalism with meaningful details; ensure responsiveness without sacrificing creative vision

### React & Code Quality
- Functional components with hooks
- Semantic HTML + accessibility (WCAG AA)
- Performance optimization (memoization, lazy loading)
- Clean, readable code with descriptive naming

## Claude Code Setup

The `.claude/` directory contains configuration for Claude Code:
- `settings.local.json` — Local configuration with permissions for bash commands, environment variables, and hooks
- `commands/` — Custom command files:
  - `audit.md` — Security audit: runs `npm audit` and `npm audit fix` to manage vulnerabilities
  - `write-test.md` — Test generation: prompts for writing comprehensive tests using Vitest + Testing Library

Run these commands via Claude Code to automate common tasks.

### Security Status
Last audit: April 15, 2026
- All 14 vulnerabilities fixed with `npm audit fix --force`
- Updated: `ai` (5.0.51 → 6.0.161), `next` (15.5.14 → 15.5.15)
- Test suite: 13/13 passing (MessageList tests updated for `ai@6.0.161` compatibility)

## Windows-specific
`node-compat.cjs` is required via `NODE_OPTIONS` to fix Node 25+ Web Storage SSR globals. The package.json scripts use `cross-env "NODE_OPTIONS=--require ./node-compat.cjs"` (quotes required on Windows).
