# DocuCheck – Smart Document Verification Platform

**Verify your documents before submission. Catch discrepancies. Avoid preventable rejections.**

DocuCheck is an AI-powered document verification platform designed for Indian government applications, including scholarships, competitive exams, passports, and KYC.

It helps users identify document inconsistencies, validate photo and signature specifications, review extracted information, and prepare submission-ready checklists before uploading documents to official portals.

---

## Overview

Small errors in official documents can lead to application delays or rejection. Common problems include name mismatches, incorrect date formats, expired certificates, and incorrect photo or signature dimensions.

DocuCheck addresses these problems through a combination of AI-powered document extraction and deterministic validation logic.

**The goal:** Help users identify potential issues before submitting their applications.

### Live Deployment

- **Frontend (Vercel):** https://docucheck-rosy.vercel.app
- **Backend API:** Hosted on Render
- **Database:** MongoDB Atlas
- **Important:** Use generated **dummy/sample documents only** when testing the live deployment.

## Key Features

### 1. Application Workspaces
- Organize documents by application type.
- Supported categories: Scholarships, Exams, Passports, and KYC.
- Manage documents and verification reports within individual workspaces.

### 2. Secure Document Vault
- Supports JPG, PNG, and PDF files up to 5 MB.
- Validates file MIME types and magic bytes.
- Encrypts uploaded files at rest using AES-256-GCM.
- Uses random 12-byte IVs and UUID-based filenames.

### 3. AI-Powered Document Extraction
- Integrates Google Gemini Vision/PDF for document analysis.
- Extracts relevant document fields into structured JSON.
- Uses Zod validation for extracted data.
- Highlights missing or low-confidence fields for manual review.
- Requires human verification before relying on extracted information.

### 4. Deterministic Document Comparison
- Name similarity and mismatch detection.
- Strict date parsing and comparison using Day.js.
- Certificate expiry validation.
- Missing-document detection.
- Rule-based verification templates.
- Document readiness score from 0–100.

### 5. Bilingual Issue Guidance
- English and Hindi guidance for detected issues.
- Explains why discrepancies may cause application problems.
- Provides general corrective steps.
- Includes static fallback guidance when AI services are unavailable.

### 6. Photo & Signature Validator
- Validates image dimensions, file size, and format.
- Supports configurable example portal specifications.
- Resizes and compresses images using Sharp.
- Processes files in memory.

### 7. PDF Generation
- Generates draft Name Discrepancy Affidavits.
- Adds visible DRAFT watermarks and disclaimers.
- Masks Aadhaar numbers in generated documents.
- Generates downloadable application checklists.
- Uses PDF-Lib for PDF generation.

### 8. Data Retention & Privacy
- Configurable automatic file retention (default: 24 hours).
- Hourly cleanup using Node-Cron.
- Password-confirmed account data deletion.
- Avoids logging personal document contents and sensitive values.

---

## System Architecture

DocuCheck follows a client-server architecture with a hybrid AI and deterministic verification pipeline.

```mermaid
flowchart TD
    A[React + Vite Frontend] -->|JWT + HTTPS| B[Express REST API]

    B --> C[Authentication & Authorization]
    B --> D[Document Processing]

    D --> E[Gemini AI Extraction]
    D --> F[Deterministic Comparison Engine]

    E --> G[Structured JSON + Confidence]
    G --> H[Human Review]

    H --> F
    F --> I[Verification Report]

    B --> J[MongoDB Atlas]
    B --> K[AES-256-GCM Encrypted File Storage]
    B --> L[Photo & Signature Validation]
    B --> M[PDF Generation]

    N[Node-Cron Retention Job] --> K
    N --> J
```

### Verification Workflow

1. User creates an application workspace.
2. User uploads supporting documents.
3. Backend validates uploaded file types and formats.
4. Gemini extracts relevant information.
5. Extracted fields are validated and presented for human review.
6. Deterministic comparison logic checks document consistency.
7. The platform generates a readiness report and corrective guidance.
8. Users can download checklists and draft affidavits.

---

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 18, Vite |
| Styling | Tailwind CSS v4 |
| Routing | React Router v7 |
| HTTP Client | Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| AI Integration | Google Gemini API (`@google/genai`) |
| Validation | Zod |
| Authentication | JWT, bcrypt |
| Security | Helmet, CORS, Express Rate Limit |
| File Processing | Multer, Sharp |
| PDF Generation | PDF-Lib |
| Utilities | Day.js, Fuse.js, Node-Cron |
| Configuration | dotenv |

---

## Project Structure

```text
DocuCheck/
│
├── client/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── storage/
│   ├── package.json
│   └── ...
│
├── .gitignore
└── README.md
```

---

## Getting Started

Follow these instructions to run DocuCheck locally.

### Prerequisites

Make sure you have installed:

- Node.js 18 or later (tested on Node.js 22).
- npm.
- MongoDB Atlas account or local MongoDB installation.
- Google Gemini API key.

### 1. Clone the Repository

```bash
git clone https://github.com/Shiva181006/docucheck.git

cd docucheck
```

### 2. Configure Environment Variables

Create environment files using the provided examples:

**Windows PowerShell:**

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Generate secure random 32-byte hexadecimal keys for JWT signing and file encryption:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Run this command separately for each secret.

Configure `server/.env`:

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

Configure `client/.env` according to the variables required by your frontend.

**Important:** Never commit real `.env` files, API keys, database credentials, or encryption secrets to GitHub.

### 3. Install Backend Dependencies

```bash
cd server

npm install
```

### 4. Run Backend Tests

```bash
npm test
```

### 5. Seed Demo Data (Optional)

```bash
npm run seed
```

This creates a demo account with fake documents:

```text
Email: demo@docucheck.example
Password: DemoPass123!
```

### 6. Start the Backend

```bash
npm run dev
```

### 7. Install Frontend Dependencies

Open a second terminal:

```bash
cd client

npm install
```

### 8. Run Frontend Tests

```bash
npm test
```

### 9. Start the Frontend

```bash
npm run dev
```

Open your browser:

```text
http://localhost:5173
```

---

## Security & Privacy

Security and data minimization are important parts of DocuCheck's architecture.

| Security Area | Implementation |
|---|---|
| File Encryption | AES-256-GCM encryption at rest |
| File Validation | MIME type and magic-byte verification |
| Authentication | JWT-based authentication |
| Password Security | bcrypt hashing |
| Aadhaar Protection | Masking before persistence and PDF generation |
| File Processing | In-memory processing for image and PDF operations |
| Automatic Retention | Configurable hourly cleanup |
| Data Deletion | Password-confirmed account data deletion |
| API Protection | Helmet, CORS and rate limiting |
| Logging | Avoids logging sensitive document values |

### Important Privacy Decisions

- Original uploaded filenames are discarded in encrypted storage.
- Each encrypted file uses a fresh random IV and UUID filename.
- Full Aadhaar numbers are masked before database persistence.
- Image resizing and PDF generation use in-memory buffers.
- Ownership checks prevent access to other users' resources.
- Production startup rejects weak or placeholder secrets.

---

## Known Limitations

- In-memory extraction and explanation caches reset when the backend restarts.
- Encrypted files stored in `server/storage/` on ephemeral container disks (such as free-tier Render) are cleared on restarts or redeploys; object storage (such as S3 or Cloudflare R2) is recommended for persistent multi-instance deployments.
- Photo and signature dimensions are configurable examples, not universal government portal requirements.
- The default example specifications must be checked against the target portal's current guidelines.
- Affidavit generation currently supports English using standard PDF fonts.
- Affidavit formats, stamp paper requirements, and notary rules vary by state and authority.
- Free-tier Gemini API usage may be subject to Google's data-use policies. Use dummy documents for testing.
- AI-generated Hindi administrative and legal guidance should be manually reviewed.

---

## Future Improvements

Potential areas for further development:

- Additional document formats and configurable portal validation profiles.
- More regional language support.
- Improved extraction confidence and document review workflows.
- Expanded application-specific verification rules.
- Deployment monitoring and automated testing.

---

## Screenshots

Screenshots of the application will be added here.

| Application Workspace | Document Verification |
|---|---|
| Application workspace interface | Document upload and review interface |
| Readiness Report | Photo & Signature Validator |
| Verification results and guidance | Image specification validation |

---

## Disclaimer

DocuCheck is an assistance tool for preliminary document verification. It does not guarantee acceptance by any government authority or official application portal.

Users should always verify document requirements, submission guidelines, and legal requirements using the relevant official sources.

---

**Built with React, Node.js, MongoDB, and Google Gemini.**

