# BriefReady — Zero-Assumption Project Brief Review

Turn messy client requests (WhatsApp dumps, email threads, chat screenshots, PDFs, or DOCX files) into an **evidence-backed, editable project brief**, deliverables checklist, **Out-of-Scope Shield**, and channel-aware follow-up reply—**without ever presenting assumptions as facts**.

- Every confirmed detail cites an **exact verbatim quote** verified deterministically against the source text.
- Every vague term (`modern`, `simple`, `clean`, `ASAP`, `quickly`, `soon`, `professional`, etc.) is flagged with its **Expectation Gap** risk.
- Every missing or uncertain decision (`"not sure"`, `"maybe later"`) stays strictly marked **`"To be confirmed"`**.
- **Stateless backend + zero external database + zero login.** Sessions auto-save locally in `localStorage` with re-importable `.json` snapshots.

---

## Architecture Overview

```mermaid
flowchart LR
    subgraph Client["Browser (Stateless / Zero DB)"]
        Input["Split-Pane Source\nText / Screenshot / PDF / DOCX"]
        Clean["chatCleaner.ts\nTimestamp & Quote Stripper"]
        PII["piiScrubber.ts\nLocal Redaction"]
        Store["localStorage +\nJSON Backup & v1→v2 History"]
        Fallback["fallbackParser.ts\nLocal Deterministic Engine"]
    end

    subgraph Server["Next.js 16 Stateless API Routes"]
        Analyze["POST /api/analyze"]
        Resolve["POST /api/resolve-followup"]
        Health["GET /api/health"]
        Guard["Security Guard\nZod v4 · Rate Limit · Magic Bytes\nNonce XML Delimiters"]
        Gemini["server/gemini.ts (server-only)\n@google/genai · GEMINI_MODEL"]
        Verify["quoteVerifier.ts +\nreadiness.ts"]
    end

    Input --> Clean --> PII
    PII --> Analyze --> Guard --> Gemini --> Verify --> Client
    PII --> Resolve --> Guard --> Gemini --> Verify --> Client
    Analyze -. "No Key / Timeout / Error" .-> Fallback
    Client <--> Store
```

---

## 3 Named Improvements — Test Each in 60 Seconds

### 1. Deterministic Verbatim Quote Verifier & Hallucination Catch Counter
1. Click the **`Web`** sample pill (`"Hey, can you build a modern website quickly for our studio?"`) and click **Analyze Request**.
2. Open the **Audit** tab — vague terms (`"modern"`, `"quickly"`) are automatically flagged with their **Expectation Gap** risk even in Local Fallback Mode.
3. Click any **verbatim quote chip** to scroll to and highlight the exact character-offset span inside the pinned left pane. The Readiness Header shows live verification stats (e.g., `verified verbatim` and any unverified AI citations caught and downgraded to `Unverified Quote`).

### 2. Adaptive 39-Dimension Library Routing
1. After analyzing any sample (`Web`, `Design`, `Video`, or `Mobile`), click the **`X active · Y pruned`** pill in the Scope Readiness Header.
2. Inspect which domain-specific dimensions were activated (with `Blocker` and qualitative `Rework Risk` tags) and which irrelevant dimensions were pruned automatically.

### 3. Non-Destructive Round-Trip Follow-Up Resolver (`Do Not Quote Yet → Safe to Quote`)
1. With Sample #1 analyzed (`Do Not Quote Yet`), scroll to **Round-Trip: Paste Client's Reply** on the left pane.
2. Click **Load Sample Client Reply** → **Resolve Follow-Up**.
3. Watch the live green diff banner jump the Scope Readiness score, badge newly answered dimensions **`Confirmed (Follow-Up)`**, preserve any manual edits (**`Confirmed (Manual)`**), and keep `"CMS: Not sure yet, maybe later"` strictly **`"To be confirmed"`**.
4. Open the **Session Timeline (`v1 / v2`)** dropdown in the top bar to jump between snapshots or restore earlier revisions.

---

## Security & Privacy Design

- **Client-Side PII Redaction:** Deterministic regex masking (`[CLIENT_EMAIL]`, `[CLIENT_PHONE]`, `[CLIENT_URL]`, optional `[CLIENT_HANDLE]`) runs strictly in the browser before requests leave for `/api/analyze`.
- **Nonce-Hardened Prompt Isolation:** Untrusted client text is wrapped in per-request random XML tags (`<client_request_<nonce>>`) with delimiter-collision sanitization and strict data-only system instructions.
- **Server-Side Magic-Byte File Validation:** Uploads (max 5 MB) verify actual PNG/JPEG/WEBP/PDF binary headers instead of trusting extensions or declared MIME types.
- **Strict Zod v4 Runtime Validation:** Enforced on API inputs, structured Gemini outputs (`responseJsonSchema: z.toJSONSchema(...)`), imported `.json` backups, and `localStorage` rehydration.
- **Zero-XSS Rendering:** Quote highlight spans render declaratively via React nodes — zero `dangerouslySetInnerHTML`.
- **Hardened HTTP Headers (`next.config.ts`):** CSP (`object-src 'none'`, `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and `poweredByHeader: false`.
- **Server-Only Key Isolation:** `src/lib/server/gemini.ts` imports `server-only` so `GEMINI_API_KEY` can never enter client bundles.
- **Rate Limiting & Timeout Fallback:** Sliding-window per-IP rate limiting + 25s Gemini timeout with graceful fallback to deterministic local analysis. *(Production note: for multi-region serverless scaling, swap the in-memory limiter in `src/lib/server/rateLimit.ts` with Upstash Redis.)*

---

## Local Setup

### Prerequisites
- Node.js **20.9+** (tested on Node.js LTS)
- Optional: a Google AI Studio API key (`GEMINI_API_KEY`) for live multimodal Gemini analysis (PNG/JPG/WEBP/PDF OCR + deeper semantic scoping). Without a key, BriefReady runs smoothly in **Local Deterministic Fallback Mode**.

### Run Locally
```bash
git clone <your-repo-url>
cd BriefReady
npm install
cp .env.example .env.local
# (Optional) Edit .env.local and add GEMINI_API_KEY and optional GEMINI_MODEL
npm run dev
```

Open `http://localhost:3000`.

### Scripts
- `npm run dev` — Start Next.js 16 dev server (Turbopack)
- `npm run test` — Run Vitest unit tests (`quoteVerifier`, `piiScrubber`, `chatCleaner`, `readiness`, `fallbackParser`, `fileSecurity`)
- `npm run typecheck` — Strict TypeScript check (`tsc --noEmit`)
- `npm run lint` — ESLint check (`eslint-config-next`)
- `npm run build` — Production build

### Gemini Model Configuration
`GEMINI_MODEL` is configurable via environment variable and defaults to **`gemini-3.5-flash-lite`** (the active, fast successor to deprecated `gemini-2.5-flash`). For deeper reasoning on complex multi-document requests, set:
```env
GEMINI_MODEL=gemini-3.8-flash
```

---

## Deploying to Vercel

1. Push this repository to GitHub (`.env.local` is gitignored).
2. Import the repository in **Vercel** (framework auto-detected as Next.js).
3. Add optional environment variables in **Project Settings → Environment Variables**:
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` *(optional, defaults to `gemini-3.5-flash-lite`)*
4. Deploy. Verify live status via `GET /api/health` (returns `{ status: "ok", mode: "gemini" | "fallback", model }`).

---

## Transparent Disclosure (Hackathon Rules 6 & 7)

**Core Frameworks, Libraries & APIs:**
- **Next.js 16** (App Router + Turbopack), **React 19**, **TypeScript 5** (strict mode + `noUncheckedIndexedAccess`)
- **Tailwind CSS v4** & **Lucide React** icons
- **Google GenAI SDK (`@google/genai`)** targeting configurable `GEMINI_MODEL` (default `gemini-3.5-flash-lite`) with structured JSON outputs (`responseJsonSchema`) and native multimodal image/PDF input
- **Zod v4** for schema validation and JSON Schema generation
- **Mammoth** (lazy-loaded client-side `.docx` text extraction)
- **`server-only`** for secret-module isolation
- **Vitest** for deterministic core unit testing
- **Google Fonts (`Inter`, `JetBrains Mono`)** via `next/font/google`

**AI-Assisted Development Disclosure:**
- Application architecture, UI components, deterministic verifiers, unit tests, and documentation were developed with AI coding assistance (**Antigravity / Google DeepMind**) and reviewed/validated with automated TypeScript, ESLint, Vitest, and production build checks.
- No external database, OAuth provider, or hidden tracking is used. All data stays strictly in the user's browser (`localStorage`) except text/files explicitly submitted for analysis.
