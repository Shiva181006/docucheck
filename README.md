# DocuCheck

**Pre-submission document verification for Indian government applications (scholarships, exams, passport, KYC).**

## Problem Statement

In India, lakhs of scholarship, competitive exam, passport, and KYC applications are delayed or rejected due to small, preventable discrepancies across documents: slight name spelling or initial differences, swapped day/month in Dates of Birth, expired income certificates, or wrong photo/signature dimensions and KB sizes. **DocuCheck** catches these mismatches *before* you submit on the official portal.

---

## Key Features

- **Application Workspaces:** Group documents per submission (`scholarship`, `passport`, `kyc`, `exam`).
- **Encrypted File Vault:** Magic-byte + MIME validation (`JPG`, `PNG`, `PDF` up to 5 MB) encrypted at rest with **AES-256-GCM** (random 12-byte IV per file, random UUID filenames).
- **Hybrid AI + Deterministic Architecture:**
  - Google Gemini Vision/PDF reads documents into strict Zod-validated JSON (`aiService.js`), with mandatory human-in-the-loop review and yellow highlights on `null` or low-confidence fields.
  - Pure deterministic code (`compareService.js`) handles all name fuzzy matching, strict `dayjs` date parsing/comparisons, rule-template expiry checks, missing-document checks, and 0–100 readiness scoring.
- **Bilingual Fix Guidance (English & Hindi):** Explains why issues cause rejection and suggests general fix steps, using non-personal issue metadata only, with built-in static fallbacks if AI is unavailable.
- **Photo & Signature Spec Tools (`sharp`):** Validate dimensions/size/format against configurable example portal profiles and auto-resize/compress in memory to fit.
- **Draft Affidavit & Checklist PDFs (`pdf-lib`):** In-memory Name Discrepancy Affidavit draft (with `DRAFT` watermark, state/authority disclaimer, and masked Aadhaar) plus downloadable submission checklist PDF.
- **Short Retention & Instant Wipe:** Hourly `node-cron` auto-deletion (`RETENTION_HOURS`, default 24h) and password-confirmed `DELETE /api/me/data`.

---

## Architecture Diagram

```mermaid
flowchart LR
    U["React + Vite Client"] -->|"JWT Bearer + HTTPS/JSON"| API["Express API + Helmet + CORS + Rate Limit"]
    API -->|"Encrypted Blobs (AES-256-GCM)"| FS["/server/storage/*.enc"]
    API -->|"Users, Apps, Docs (masked Aadhaar), Reports (max 5)"| DB["MongoDB (Mongoose)"]
    API -->|"Decrypted image/PDF (Extract only)"| AI["server/services/aiService.js -> Google Gemini"]
    API -->|"Non-PII issue code/field/severity (Explain)"| AI
    API -->|"Verified JSON fields"| CMP["Deterministic Engine (compareService.js + ruleTemplates.js)"]
    API -->|"In-memory image/PDF buffers"| TOOLS["imageService.js (sharp) & pdfService.js (pdf-lib)"]
    CRON["node-cron (Hourly Retention Sweep)"] -->|"1. Unlink .enc -> 2. Delete DB rows"| FS
    CRON --> DB
```

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS v4, React Router v7, Axios
- **Backend:** Node.js, Express, Mongoose (MongoDB Atlas)
- **AI:** `@google/genai` (Google Gemini Vision/PDF, isolated in `server/services/aiService.js`)
- **Security & Utilities:** `bcrypt`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `zod`, `multer`, `dayjs`, `fuse.js`, `sharp`, `pdf-lib`, `node-cron`, `dotenv`

---

## Setup Steps

### 1. Prerequisites
- Node.js 18+ (tested on Node 22)
- MongoDB Atlas (free tier) or local MongoDB
- Google Gemini API key

### 2. Configure Environment Variables

Copy the example files (never commit `.env` files):

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Generate random 32-byte hex keys for `JWT_SECRET` and `FILE_ENCRYPTION_KEY`:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Fill `server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_64_hex_chars_secret
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
FILE_ENCRYPTION_KEY=your_64_hex_chars_encryption_key
GEMINI_API_KEY=your_google_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
RETENTION_HOURS=24
```

### 3. Install, Seed Demo Data & Run

**Backend:**
```powershell
cd server
npm install
npm test
npm run seed   # Optional: creates demo@docucheck.example / DemoPass123! with FAKE docs
npm run dev
```

**Frontend (new terminal):**
```powershell
cd client
npm install
npm test
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Privacy & Security Decisions

- **Encryption at Rest:** Every uploaded file is encrypted with AES-256-GCM using a fresh 12-byte random IV and stored under a random UUID filename; original filenames are discarded.
- **Aadhaar Minimization:** Full 12-digit Aadhaar numbers are masked to `XXXX XXXX 1234` inside `aiService.js` and `PATCH /fields` before caching or database persistence, and are never included in cross-checks or PDFs.
- **In-Memory Processing:** Photo resizing (`sharp`), affidavit drafts, and checklist PDFs (`pdf-lib`) operate purely on decrypted in-memory Buffers and stream directly to the owner with `Cache-Control: no-store`.
- **Safe Retention & Instant Erasure:** `node-cron` deletes encrypted files on disk *before* deleting database records so transient failures never leave orphaned files. `DELETE /api/me/data` wipes all user artifacts after password verification.
- **Zero-PII Logs & Strict Boundaries:** Request bodies, extracted values, filenames, tokens, and API keys are never logged. Ownership checks return `404` (not `403`) for resources belonging to other users, and production startup refuses weak/placeholder secrets.

---

## Known Limitations

- **In-memory caches reset on server restart:** Extraction (`SHA-256 + docType`) and explanation caches live in Node memory, so restarts clear cached hits.
- **Example portal specs:** Photo (`200x230 px, <= 50 KB`) and signature (`140x60 px, <= 30 KB`) specs are configurable examples—always verify your target portal's exact current rules.
- **English-only affidavit draft:** Draft affidavits use `pdf-lib` standard Helvetica fonts in English; format and stamp paper rules vary by state/notary.
- **Free-tier AI data-use caveat:** Free-tier Gemini API keys may be subject to Google's free-tier data review policies—**use dummy/fake documents only**.
- **AI Hindi guidance needs review:** Machine-translated Hindi legal/administrative terminology should be verified by the user alongside the portal's official instructions.

---

## Screenshots (Placeholders)

- `[Screenshot Placeholder: Applications Workspace List]`
- `[Screenshot Placeholder: Encrypted Upload Cards & Yellow-Highlighted Review Modal]`
- `[Screenshot Placeholder: Readiness Report Gauge & English/Hindi Fix Guidance]`
- `[Screenshot Placeholder: Photo/Signature Spec Validator & Affidavit Draft PDF]`
