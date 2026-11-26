# DocuMind frontend

JavaScript React application for the local FastAPI backend. No sign-in is required.

## Run locally

Keep Ollama running (`ollama serve`) and start FastAPI from `backend/`:

```bash
source .venv/bin/activate
python -m uvicorn app.main:app --reload
```

In a separate terminal, from `frontend/`:

```bash
npm install
npm run dev
```

Open http://127.0.0.1:5173. The Vite server proxies `/api` requests to
http://127.0.0.1:8000, so no browser CORS configuration is needed for local use.

## What works

- Load and refresh the stored document library.
- Upload one or more PDF, TXT, or DOCX files, including by dropping files.
- Search all documents or scope a question to one document.
- Ask complete questions using the local RAG pipeline.
- Read Markdown answers, copy answers, and inspect original retrieved passages.
- Click supported inline citation labels to open the corresponding passage.
- Start a new conversation or stop waiting for an in-flight answer.

The backend currently treats each question independently. The visible conversation
is kept in browser memory and resets on refresh; previous messages are not sent
as model context. Stopping a request cancels the browser's wait; server-side model
generation may finish independently. Re-uploading a file currently creates another
stored document.

## Build

```bash
npm run build
npm run preview
```

Preview also proxies the local backend. The static build needs an equivalent
`/api` reverse proxy when served elsewhere. This project is configured for local
development, not public deployment. Fonts have local fallbacks when offline.
