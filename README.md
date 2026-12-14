# LEXORA — AI-Powered Legal Research Assistant

> **Your Intelligent Legal Research Assistant.**

LEXORA is a full-stack legal-tech SaaS platform built on a custom JavaScript Retrieval-Augmented Generation (RAG) pipeline using **Node.js**, **Express**, **MongoDB Atlas Vector Search**, **Google Gemini (`@google/genai` & `gemini-embedding-001`)**, and **React + Vite + Tailwind CSS**.

---

## Core Features

- **JWT Authentication & Workspace Isolation**: Register, sign in, update researcher profile/password, and scope every uploaded document, vector chunk, and chat strictly to the authenticated user.
- **Page-by-Page PDF Ingestion**: Upload single or multiple legal PDFs via Multer; extract text page by page with `pdf-parse` while preserving exact page boundaries.
- **Overlapping Text Chunking**: Splits extracted text into overlapping chunks with metadata (`userId`, `documentId`, `documentName`, `pageNumber`, `chunkIndex`, `text`, `embedding`).
- **Gemini Vector Embeddings & Atlas Vector Search**: Embeds document chunks and user queries with `gemini-embedding-001` (768 dimensions) and retrieves relevant clauses via MongoDB Atlas `$vectorSearch`.
- **Grounded Legal Q&A with Exact Citations**: Gemini generates structured Markdown legal analysis citing exact `[Document Name, p. X]` references and explicitly states when uploaded documents lack sufficient information.
- **Executive Legal Summarization**: Generate and regenerate structured legal summaries covering parties, key issues, obligations, dates, and risks.
- **Persistent Chat History & Sources Panel**: Conversations and retrieved citations are saved in MongoDB for full auditability.

---

## RAG Pipeline Architecture

```text
PDF Upload (Multer)
  -> Page-by-Page Text Extraction (pdf-parse)
  -> Overlapping Text Chunking (utils/textChunker.js)
  -> Gemini Embeddings (gemini-embedding-001, 768-d)
  -> MongoDB Atlas Storage (Document + DocumentChunk)

User Question
  -> Query Embedding (RETRIEVAL_QUERY)
  -> MongoDB Atlas $vectorSearch (scoped by userId & optional documentIds)
  -> Grounded Context Assembly
  -> Gemini LLM (@google/genai)
  -> Cited Answer + Auditable Sources Panel
```

---

## Project Structure

```text
LEXORA/
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   └── env.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── chatController.js
│   │   └── documentController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   ├── uploadMiddleware.js
│   │   └── validateMiddleware.js
│   ├── models/
│   │   ├── Chat.js
│   │   ├── Document.js
│   │   ├── DocumentChunk.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── chatRoutes.js
│   │   └── documentRoutes.js
│   ├── services/
│   │   ├── geminiService.js
│   │   ├── pdfService.js
│   │   ├── ragService.js
│   │   └── vectorSearchService.js
│   ├── tests/
│   │   └── smoke.test.js
│   ├── uploads/
│   ├── utils/
│   │   └── textChunker.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
└── README.md
```

---

## Setup Instructions

### 1. Prerequisites

- **Node.js** v18+ (tested on v22.21.0)
- **MongoDB Atlas** cluster (M0 free tier or higher)
- **Google Gemini API Key** from Google AI Studio

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and provide your secrets:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/lexora?retryWrites=true&w=majority
MONGODB_VECTOR_INDEX=vector_index

JWT_SECRET=<replace-with-a-64-char-random-hex-secret>
JWT_EXPIRES_IN=7d

GEMINI_API_KEY=<your-google-gemini-api-key>
GEMINI_CHAT_MODEL=gemini-2.5-flash
GEMINI_EMBEDDING_MODEL=gemini-embedding-001

MAX_FILE_SIZE_MB=20
```

### 3. Configure MongoDB Atlas Vector Search Index

In MongoDB Atlas, navigate to **Atlas Search -> Create Search Index -> JSON Editor** on the `documentchunks` collection inside the `lexora` database.

Use the index name `vector_index` (matching `MONGODB_VECTOR_INDEX`) and the following definition:

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 768,
      "similarity": "cosine"
    },
    {
      "type": "filter",
      "path": "userId"
    },
    {
      "type": "filter",
      "path": "documentId"
    }
  ]
}
```

> Note: `userId` and `documentId` filter fields are required so Atlas `$vectorSearch` enforces per-user isolation and document scoping at query time. If the Atlas index is not yet created, LEXORA automatically logs a warning and falls back to user-scoped cosine similarity.

### 4. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
```

### 5. Start Development Servers

In terminal 1 (Backend API on port `5000`):

```bash
cd backend
npm run dev
```

In terminal 2 (Frontend Vite dev server on port `5173`):

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests directly to `http://localhost:5000`.

---

## API Reference

### Authentication
- `POST /api/auth/register` — Register a new user account
- `POST /api/auth/login` — Authenticate and receive a JWT
- `GET /api/auth/me` — Get current user profile and workspace statistics
- `PUT /api/auth/profile` — Update profile details or change password

### Documents
- `POST /api/documents/upload` — Upload 1–5 PDF files (`file` or `files` form field)
- `GET /api/documents` — List authenticated user's documents (supports `search`, `status`, `category`)
- `GET /api/documents/:id` — Get single document details
- `DELETE /api/documents/:id` — Delete document, PDF file, and all associated vector chunks
- `POST /api/documents/:id/summarize` — Generate or retrieve structured legal summary

### AI Legal Chat
- `POST /api/chat` — Send a question (`message`, optional `chatId`, optional `documentIds`)
- `GET /api/chat/history` — List all saved conversations for the user
- `GET /api/chat/:id` — Fetch full conversation thread and citations
- `DELETE /api/chat/:id` — Delete a saved conversation

### Health
- `GET /api/health` — Check API, database connectivity, and configuration readiness
