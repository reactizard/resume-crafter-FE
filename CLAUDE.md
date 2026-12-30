# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — start Next.js dev server on **port 3001** (note: not the default 3000)
- `npm run build` — production build
- `npm run start` — run the built app
- `npm run lint` — ESLint (Next + TS + Prettier integration)

There is no test runner configured.

## Stack & Conventions

- **Next.js 16 App Router** with **React 19**, **TypeScript strict**, **Tailwind v4** (CSS-vars based, see [app/globals.css](app/globals.css)).
- **shadcn/ui** in `new-york` style with Lucide icons; the `@magicui` registry is also configured ([components.json](components.json)). Aliases: `@/components`, `@/components/ui`, `@/lib`, `@/lib/utils`, `@/hooks`. The `@/*` path alias is rooted at the project root, so e.g. `@/services/api` resolves to [services/api.ts](services/api.ts).
- **Prettier** ([.prettierrc](.prettierrc)): no semicolons, double quotes, trailing `es5`, 100-col print width, 2-space indent, with `prettier-plugin-tailwindcss`. Match this when editing — ESLint runs Prettier as a rule.
- **Themes**: `next-themes` is configured with four themes — `light`, `dark`, `dracula`, `glass` — wired in [app/(app)/layout.tsx](<app/(app)/layout.tsx>). New theme tokens must exist in `globals.css`. The public pages (`/`, `/login`, `/privacy`) are always dark: see `DARK_ONLY_PATHS` in [components/theme-provider.tsx](components/theme-provider.tsx).

## Architecture

### Route groups

- `app/(app)/` — authenticated app shell. Its [layout.tsx](<app/(app)/layout.tsx>) wraps children with `ThemeProvider` + `SidebarProvider` + `AppSidebar` + `AppNavbar` and constrains content to `max-w-4xl`. Pages here include `dashboard`, `cover-letter`, and `resume/versions[/create]`.
- `app/(marketing)/` — the public landing page at `/`. It is static; [proxy.ts](proxy.ts) sends visitors who have the login cookie to `/dashboard`. Its hero reuses the editor's `SuggestionGroup` with sample data.
- `app/(auth)/` — public auth pages (currently just `login`). Uses its own full-screen layout (no sidebar).

### API layer (`services/`)

All HTTP traffic goes through the single fetch wrapper [services/api.ts](services/api.ts). Two behaviors there are load-bearing:

1. Every request is sent with `credentials: "include"` against `/api/v1/<endpoint>` (see Environment) — auth is **cookie-based**, not bearer-token. Don't add `Authorization` headers.
2. On `401`/`403` for non-`auth/*` endpoints, `handleUnauthorized()` calls `auth/logout` (raw `fetch`, to avoid recursion) and `window.location.replace("/login")`. A module-level `isHandlingUnauthorized` flag prevents loops. New endpoints get this behavior for free; don't reimplement auth handling per-call.

Service modules ([services/auth.service.ts](services/auth.service.ts)) wrap `api()` and export typed functions. Follow this pattern for new domains rather than calling `fetch` directly from components.

### UI layout

The app shell is the `AppSidebar` ([components/app-sidebar.tsx](components/app-sidebar.tsx)) — its nav structure is a **hardcoded `items` array** at the top of the file. Adding a new top-level page means appending to that array (with optional `children` for nested routes). The sidebar handles its own logout via `authService.logout()` then `router.replace("/login")`.

### Dynamic resume form

[app/(app)/resume/versions/create/page.tsx](<app/(app)/resume/versions/create/page.tsx>) is the most non-obvious page:

- PDF text is extracted **client-side** via dynamic `import("pdfjs-dist")` with the worker URL resolved via `new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url)`. Keep that pattern — it's required for the worker to load under Next's bundler.
- Extracted text is `POST`ed to `resumes/structure`; the backend returns an arbitrary `JsonObject`.
- That object is rendered into a form by the recursive `renderNode(label, value, path)` function: objects → cards/sections, primitive arrays → newline-joined `Textarea`, object arrays → bordered repeated subforms, primitives → `Input` (or `Textarea` if long). Edits are committed via `setValueAtPath`, which deep-clones with `structuredClone` and walks `path` (a mixed `(string | number)[]`).

If you change the schema-to-form rendering, preserve immutability through `setValueAtPath` — the form relies on returning a new root object so React re-renders.

### Cover letter generation

[app/(app)/cover-letter/page.tsx](<app/(app)/cover-letter/page.tsx>) calls `POST cover-letters` (generation) and `POST cover-letters/score`. The generated text comes back under one of several keys (`coverLetter`, `letter`, `data.content`, `data.letter`, `content`) — keep the fallback chain when touching the response handling.

PDF download uses `@react-pdf/renderer`'s `pdf(<Doc/>).toBlob()` flow with [app/(app)/cover-letter/_components/pdf-layout.tsx](<app/(app)/cover-letter/_components/pdf-layout.tsx>). This is distinct from `pdfjs-dist` (which is reading-only, used on the resume page).

## Environment

- `NEXT_PUBLIC_GOOGLE_CLIENT_ID` — required; Google is the only way to sign in.
- `BACKEND_URL` — backend origin with no path (e.g. `https://my-api.onrender.com`). `next.config.ts` forwards `/api/v1/*` there so the login cookie is first-party. Required on Vercel.
- `NEXT_PUBLIC_CONTACT_EMAIL` — shown publicly on `/privacy`. Required on Vercel.
- `NEXT_PUBLIC_CHROME_STORE_URL` — optional; the extension's store listing. Until it is set, the landing page says "coming soon".
- `NEXT_PUBLIC_SITE_URL` — optional; overrides the public address used in link previews and the sitemap. On Vercel it defaults to the production domain.
- `NEXT_PUBLIC_API_URL` — optional; overrides the default `/api/v1` base to call a backend directly (e.g. `http://localhost:5001/api/v1`). Leave unset in production.
