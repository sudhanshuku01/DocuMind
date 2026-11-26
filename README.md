# DocuMind

**A local document research assistant built with React, FastAPI, and retrieval-augmented generation.**

Upload PDF, DOCX, or TXT documents, ask natural-language questions, and inspect the
original passages supplied to a locally running language model. Search the whole
library or restrict an answer to one document.

![DocuMind research workspace](docs/images/workspace.png)

## What works today

- **Document ingestion:** PDF text extraction with page metadata, DOCX extraction,
  and UTF-8 TXT support.
- **Token-aware chunking:** recursive splitting with a 200-token target and
  40-token target overlap, checked against the embedding model's input limit.
- **Local embeddings:** normalized 384-dimensional vectors generated with
  `sentence-transformers/all-MiniLM-L6-v2` on CPU.
- **Persistent retrieval:** ChromaDB stores text, metadata, and embeddings; cosine
  distance search supports document-ID filtering.
- **Local generation:** Qwen 2.5 1.5B through Ollama, composed with a LangChain
  prompt/model/parser pipeline.
- **Source inspection:** generated answers are returned with retrieved passages;
  the interface supports inline citation links when the model includes them.
- **React workspace:** multi-file upload, document selection, chat, Markdown
  answers, answer copying, and a source notebook with a responsive mobile layout.
- **Regression coverage:** concurrent database initialization, loader behavior,
  API validation, document listing, and empty-retrieval behavior.

This is a working local portfolio project under active development. There is no
authentication or role management. Each question is currently independent;
conversation memory and streaming are planned.

## See it in action

![Document answer with source inspection](docs/images/answer-and-sources.png)

The screenshots use the fictional sample documents included in this repository.

## Architecture

```mermaid
flowchart LR
    UI[React workspace] --> API[FastAPI]
    API --> Load[PDF / DOCX / TXT loaders]
    Load --> Split[Token-aware chunks]
    Split --> Embed[Sentence Transformers]
    Embed --> DB[(Persistent ChromaDB)]
    API --> Query[Question embedding]
    Query --> DB
    DB --> Context[Retrieved text and metadata]
    Context --> Prompt[LangChain prompt]
    Prompt --> LLM[Local Qwen through Ollama]
    LLM --> Answer[Answer and source passages]
    Answer --> UI
```

See [architecture and design decisions](docs/ARCHITECTURE.md) for the two pipelines,
metadata structure, and the database initialization race that was fixed.

## Stack

| Layer | Implementation |
| --- | --- |
| Frontend | React, JavaScript, Vite, CSS, Lucide, React Markdown |
| API | Python 3.11, FastAPI, Pydantic |
| Parsing | pypdf, docx2txt, UTF-8 decoding |
| Chunking | LangChain RecursiveCharacterTextSplitter |
| Embeddings | Sentence Transformers / all-MiniLM-L6-v2 |
| Storage | ChromaDB persistent client, cosine distance |
| Generation | Ollama / qwen2.5:1.5b |
| RAG composition | LangChain Core and langchain-ollama |

## Run locally

### Prerequisites

- **Python 3.11** and a virtual environment.
- **Node.js 22.12 or newer**, with npm. Node 24 is specified in `.nvmrc`.
- **Ollama**, installed from [ollama.com](https://ollama.com/).
- Internet for installing dependencies and the first model downloads. The first
  embedding request downloads MiniLM into the local Hugging Face cache.

The project has been exercised on macOS with Python 3.11. Direct Python
dependencies are pinned in `backend/requirements.txt`; npm dependencies are
recorded in `frontend/package-lock.json`.

Clone or download this repository and open a terminal at its root.

### 1. Install dependencies

```bash
python3.11 -m venv backend/.venv
source backend/.venv/bin/activate
python -m pip install -r backend/requirements.txt
```

On Windows PowerShell, activate with `backend\.venv\Scripts\Activate.ps1` instead.
The commands below use macOS/Linux shell syntax.

Install frontend dependencies:

```bash
cd frontend
npm ci
cd ..
```

### 2. Start Ollama — terminal one

```bash
ollama serve
```

Leave it running. If Ollama is already serving, reuse that instance.

In another terminal, download the configured chat model if needed:

```bash
ollama pull qwen2.5:1.5b
ollama list
```

The application uses MiniLM for embeddings, not Ollama's `nomic-embed-text` model.

### 3. Start FastAPI — terminal two

From the repository root:

```bash
source backend/.venv/bin/activate
cd backend
python -m uvicorn app.main:app --reload
```

- API: <http://127.0.0.1:8000>
- Interactive API documentation: <http://127.0.0.1:8000/docs>
- Health endpoint: <http://127.0.0.1:8000/health>

### 4. Start React — terminal three

From the repository root:

```bash
cd frontend
npm run dev
```

Open **<http://127.0.0.1:5173>**. Vite forwards `/api` requests to FastAPI on port
8000, including in `npm run preview` mode. No separate Chroma server is required.

Press **Ctrl+C** in each terminal to stop its server.

## A two-minute demo

1. Upload `test_documents/01_cedar_store.txt`.
2. Select **01_cedar_store.txt** in the sidebar.
3. Ask: **How many days after delivery can I return an unused item?**
4. Verify the answer says **30 calendar days**, then open a source passage.
5. Upload and select `test_documents/02_maple_store.txt`. Ask the same question;
   its policy is **7 calendar days**.
6. Select Cedar again and ask: **Who is the CEO of Cedar Store?** The supplied
   text does not contain that answer, so the desired response acknowledges it.

The last check tests model behavior, not a guarantee: the prompt can still be
ignored. More examples and expected results are in the [testing guide](docs/TESTING.md).

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | Check the API is responding |
| GET | `/documents` | List uploaded document IDs, filenames, and chunk counts |
| GET | `/documents/stats` | Count stored chunks |
| POST | `/documents/upload` | Upload one file as multipart form data |
| POST | `/search` | Return nearest passages, metadata, and distances |
| POST | `/chat` | Generate an answer using retrieved passages |

Example upload, run from the repository root:

```bash
curl -X POST http://127.0.0.1:8000/documents/upload \
  -F 'file=@test_documents/01_cedar_store.txt'
```

Example question:

```bash
curl -X POST http://127.0.0.1:8000/chat \
  -H 'Content-Type: application/json' \
  -d '{"question":"What is Cedar Store return policy?","top_k":3}'
```

Both question endpoints accept an optional `document_id` from `/documents` or
the upload response. Omit it or pass `null` to search the entire library.
`top_k` accepts values from 1 to 10. Questions are also checked against the
embedding model's token limit.

## Tests and build

Backend tests use temporary databases and generated fixtures. They do not need
Ollama or downloaded model weights:

```bash
cd backend
source .venv/bin/activate
python -m unittest discover -s tests -v
```

Frontend production build:

```bash
cd frontend
npm run build
```

A GitHub Actions workflow runs these checks on pushes and pull requests. It has
to run on GitHub before its hosted status is known.

## Project layout

```text
backend/
  app/
    api/           # Documents, search, and chat endpoints
    ingestion/     # Format-specific loaders and token-aware splitting
    embeddings/    # Cached MiniLM model and vector generation
    storage/       # Persistent Chroma collection and document inventory
    retrieval/     # Vector search and document metadata filtering
    llm/           # Ollama chat model client
    rag/           # Grounding prompt and LCEL answer pipeline
  tests/           # Automated API, parsing, and concurrency checks
  try_*.py         # Small learning and verification scripts
frontend/
  src/             # React UI, API helper, and styles
test_documents/    # Fictional sample policies and astronomy notes
docs/              # Architecture, testing, roadmap, and screenshots
```

## Current limits and next steps

- Answers and citations can be wrong. `sources` contains retrieved passages,
  not automatically verified supporting evidence.
- Each question is independent. Browser conversation state resets on refresh.
- Search returns nearest chunks even when a question is unrelated. There is no
  calibrated relevance threshold, reranker, or quantitative RAG benchmark yet.
- Re-uploading a file creates another document. Deletion and duplicate detection
  have not been implemented.
- Scanned PDFs need OCR. Encrypted PDFs, legacy `.doc` files, and non-UTF-8 TXT
  inputs are not supported.
- Original uploads are not retained for a full PDF viewer; extracted text,
  metadata, and vectors persist in `backend/chroma_db/`.
- This is a local single-user app without authentication, deployment hardening,
  upload-size controls, or a production hosting setup. Frontend static hosting
  needs an equivalent `/api` reverse proxy.
- Inference runs locally after model downloads. Dependencies may have telemetry;
  the UI also requests Google Fonts, with local font fallbacks. This is not an
  audited offline or zero-network system.

See the [roadmap](docs/ROADMAP.md), [troubleshooting and tests](docs/TESTING.md),
and [resume description](docs/RESUME.md). For future changes, follow
[CONTRIBUTING.md](CONTRIBUTING.md).
