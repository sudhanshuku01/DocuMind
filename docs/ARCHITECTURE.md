# Architecture and engineering decisions

DocuMind is a local, single-user application with two separate pipelines.
Retrieval is inspectable through `/search` before an answer is generated through
`/chat`. This makes parsing, retrieval, and generation failures easier to distinguish.

## Ingestion

1. React sends one file per request using multipart form data. Selecting multiple
   files creates sequential upload requests.
2. FastAPI validates the extension and rejects zero-byte inputs.
3. A loader returns entries with `page_content` and `metadata`.
   PDF entries preserve one-based physical page positions. DOCX and TXT return
   one text entry, without fabricated page numbers.
4. `RecursiveCharacterTextSplitter` measures length using MiniLM's tokenizer.
   Defaults are a 200-token target size and 40-token target overlap. Boundaries
   affect the actual overlap. PDF pages are split independently.
5. Final chunks are measured with special tokens included and checked against
   the embedding model's maximum sequence length.
6. MiniLM generates normalized 384-dimensional vectors on CPU.
7. Chroma stores the chunk text, vector, unique chunk ID, and metadata. A random
   UUID identifies the upload; the chunk ID combines that UUID with an index.

Example stored metadata:

```json
{
  "source": "notes.pdf",
  "page": 3,
  "chunk_index": 5,
  "token_count": 184,
  "document_id": "a-generated-upload-uuid"
}
```

Page numbers are PDF positions, which may differ from printed page labels.
Raw files are closed after processing; original uploads are not stored.

## Question answering

1. Pydantic validates a question, result count, and optional document ID.
2. The question is checked against the embedding input limit.
3. The same MiniLM model embeds the question, so question and chunk vectors
   inhabit the same vector space.
4. Chroma applies an optional document-ID metadata filter and returns nearby
   vectors using a cosine-distance HNSW index. Lower distance means closer;
   distance is not a correctness probability.
5. Retrieved passages receive request-local labels such as `[1]` and `[2]`.
6. The LCEL sequence `prompt | model | StrOutputParser()` formats the messages,
   calls Qwen through Ollama, and extracts the generated text.
7. The API returns the answer and the exact passages supplied as context. The
   frontend uses citation labels to open matching passages when present.

No result means no model call. Nonempty retrieval does not prove the answer is
present; the model is instructed to acknowledge missing information. That rule
and the citation instructions need evaluation rather than blind trust.

## Why these choices

| Decision | Reason and tradeoff |
| --- | --- |
| Local MiniLM embeddings | Small pretrained encoder suitable for learning; limited input length and domain coverage |
| Separate embedding and chat models | Retrieval and answer generation have different responsibilities |
| Chroma persistent client | Simple local persistence without operating another server; intended here for one backend process |
| Metadata filtering | Restricts the eligible records before semantic ranking |
| LCEL composition | Keeps prompt formatting, model invocation, and output parsing explicit |
| React and Vite proxy | Separate frontend with a straightforward local `/api` connection |
| No authentication | Keeps the scope focused on a personal research assistant and RAG engineering |

The model name, Ollama URL, embedding model, chunk defaults, and database path
currently live in their corresponding service modules. Environment-based
configuration is a future cleanup task.

## Concurrency fix

The first implementation relied on `lru_cache` around database initialization.
Concurrent first requests could both enter the initializer before the first
result was cached. Chroma's shared system could then be observed before its Rust
bindings were ready, causing tenant-validation, missing-bindings, and cache-key
errors.

`get_collection()` now acquires a process-local `Lock` **before consulting** the
cached initializer. This serializes cache misses and shares a ready collection.
It does not lock every database operation or provide cross-process coordination.
The regression test starts eight simultaneous first callers against a temporary
real Chroma database and verifies they share one usable collection.

Run the documented development server as one worker. A multi-worker deployment
would need a separate storage/deployment review; it is not covered by this lock.

## Scope of persistence

Chroma data survives backend restarts and is excluded from Git. Conversation
messages live only in React state. The backend does not receive earlier messages,
so apparent follow-up questions are not resolved from conversation history.
