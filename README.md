# BriefReady — Clear Project Briefs Without the Guesswork

**Try BriefReady:** https://briefready-codearc.vercel.app/

Turn messy client requests (WhatsApp dumps, email threads, chat screenshots, PDFs, or DOCX files) into an **evidence-backed project brief**, deliverables checklist, out-of-scope list, and natural Email or WhatsApp follow-up—**without presenting assumptions as facts**.

- Every confirmed detail cites an **exact verbatim quote** verified deterministically against the client's message.
- Every vague term (`modern`, `simple`, `clean`, `ASAP`, `quickly`, `soon`, `professional`, etc.) is flagged with its practical risk.
- Every missing or uncertain decision (`"not sure"`, `"maybe later"`) stays strictly marked **`"To be confirmed"`**.
- **Multi-project workspace:** Manage multiple client projects with per-project revision history (`v1 → v2`), pinning, archiving, search, and `Ctrl+K` quick switching.
- **Stateless backend + zero database + zero login.** Projects auto-save locally in `localStorage` with re-importable `.json` backups (v1 & v2 supported).

---

## Architecture Overview

```mermaid
flowchart LR
    subgraph Client["Browser (Stateless / Zero DB)"]
        Input["Split-Pane Workspace\nText / Screenshot / PDF / DOCX"]
        Clean["chatCleaner.ts\nTimestamp & Quote Stripper"]
        PII["piiScrubber.ts\nLocal Redaction"]
        Store["Multi-Project localStorage\n(v2 Workspace + JSON Backup)"]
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

## Key Flows — Try Each in 60 Seconds

### 1. Verbatim Quote Verifier & Vague-Term Detection
1. Open https://briefready-codearc.vercel.app/ and click **Try this example** (or pick `Web`, `Design`, `Video`, or `Mobile`).
2. Under **Review**, vague terms (`"modern"`, `"quickly"`) are automatically flagged with what to clarify before quoting.
3. Click any **verbatim quote chip** to scroll to and highlight the exact phrase inside **Original wording**. Unverified citations are automatically flagged rather than treated as confirmed.

### 2. Adaptive 39-Dimension Library Routing
1. After reviewing any sample, click the **`X checks active · Y skipped`** chip in the Readiness Header.
2. Inspect which domain-specific checks apply (with impact tiers) and which irrelevant checks were skipped to keep the review focused.

### 3. Round-Trip Follow-Up Resolver (`10% → 90%`)
1. With the `Web` sample reviewed (`Hold quote`), check the **Client note** tab to preview natural **Email** or **WhatsApp** follow-ups (no quiz options, editable text).
2. Paste the reply into **Got a reply? Paste it here** (or click **Try sample reply** → **Update brief**).
3. Watch the radial gauge roll smoothly to **90%** (`Ready to quote`), keeping manual edits locked and uncertain items (`"CMS: Not sure yet, maybe later"`) marked **`"To be confirmed"`**.
4. Open **Brief & PDF** to edit scope inline, manage deliverables and exclusions, and export as Markdown, plain text, or a printable executive PDF with signature lines.

---

## Security & Privacy Design

- **Client-Side Contact Masking:** Deterministic regex redaction (`[CLIENT_EMAIL]`, `[CLIENT_PHONE]`, `[CLIENT_URL]`, optional `[CLIENT_HANDLE]`) runs strictly in the browser before requests are sent.
- **Nonce-Hardened Prompt Isolation:** Untrusted client text is wrapped in per-request random XML tags (`<client_request_<nonce>>`) with delimiter-collision sanitization.
- **Server-Side Magic-Byte File Validation:** Uploads (max 5 MB) verify actual PNG/JPEG/WEBP/PDF binary headers instead of trusting extensions or declared MIME types.
- **Strict Zod v4 Runtime Validation:** Enforced on API inputs, structured Gemini outputs (`responseJsonSchema: z.toJSONSchema(...)`), imported `.json` backups, and `localStorage` rehydration.
- **Zero-XSS Rendering:** Highlighted quote spans render declaratively via React nodes — zero `dangerouslySetInnerHTML`.
- **Hardened HTTP Headers (`next.config.ts`):** CSP (`object-src 'none'`, `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, and `poweredByHeader: false`.
- **Server-Only Key Isolation:** `src/lib/server/gemini.ts` imports `server-only` so `GEMINI_API_KEY` never enters client bundles.
- **Rate Limiting & Timeout Fallback:** Sliding-window per-IP rate limiting + 25s timeout with graceful fallback to local deterministic analysis. *(For heavy multi-region scaling, swap the in-memory limiter in `src/lib/server/rateLimit.ts` with Upstash Redis.)*

---

## Local Setup

### Prerequisites
- Node.js **20.9+**
- Optional: a Google AI Studio API key (`GEMINI_API_KEY`) for live multimodal analysis (PNG/JPG/WEBP/PDF reading + deeper semantic review). Without a key, BriefReady runs locally in text mode.

### Run Locally
```bash
git clone https://github.com/Sanidhya-Purohit/BriefReady.git
cd BriefReady
npm install
cp .env.example .env.local
# (Optional) Edit .env.local and add GEMINI_API_KEY and optional GEMINI_MODEL
npm run dev
```

Open `http://localhost:3000`.

### Scripts
- `npm run dev` — Start Next.js 16 dev server (Turbopack)
- `npm run test` — Run 8 Vitest suites / 23 tests (`quoteVerifier`, `piiScrubber`, `chatCleaner`, `readiness`, `fallbackParser`, `replyComposer`, `fileSecurity`, `workspace`)
- `npm run typecheck` — Strict TypeScript check (`tsc --noEmit`)
- `npm run lint` — ESLint check (`eslint-config-next`)
- `npm run build` — Production build

### Model Configuration
`GEMINI_MODEL` is configurable via environment variable and defaults to **`gemini-3.5-flash-lite`**. For deeper reasoning on complex multi-document requests, set:
```env
GEMINI_MODEL=gemini-3.8-flash
```

---

## Design System
Full visual tokens, typography scale, motion physics, and anti-clutter guidelines live in [DESIGN.md](DESIGN.md).

---

## Tech Stack & Notes

**Core Frameworks, Libraries & APIs:**
- **Next.js 16** (App Router + Turbopack), **React 19**, **TypeScript 5** (strict mode + `noUncheckedIndexedAccess`)
- **Tailwind CSS v4**, **Framer Motion**, & **Lucide React** icons
- **Google GenAI SDK (`@google/genai`)** targeting configurable `GEMINI_MODEL` (default `gemini-3.5-flash-lite`) with structured JSON outputs (`responseJsonSchema`) and native multimodal image/PDF input
- **Zod v4** for schema validation and JSON Schema generation
- **Mammoth** (lazy-loaded client-side `.docx` text extraction)
- **`server-only`** for secret-module isolation
- **Vitest** for deterministic core unit testing
- **Google Fonts (`Fraunces`, `Plus Jakarta Sans`, `JetBrains Mono`)** via `next/font/google`

**Development Disclosure:**
- No external database, OAuth provider, or hidden tracking is used. All data stays strictly in the user's browser (`localStorage`) except text/files explicitly submitted for analysis.
