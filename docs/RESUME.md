# Resume and repository description

Use descriptions of the implemented baseline. Add experimental results only
after measuring them, and update this file as functionality changes.

## GitHub About description

Local document research assistant with React, FastAPI, LangChain, ChromaDB, and
Ollama. Ask questions across PDF, DOCX, and TXT files with source inspection.

Suggested repository topics: `rag`, `fastapi`, `react`, `langchain`, `chromadb`,
`ollama`, `semantic-search`, `document-question-answering`, `python`, `javascript`.

## Resume entry

**DocuMind — Local Document Research Assistant**

*Python, FastAPI, React, JavaScript, LangChain, Sentence Transformers, ChromaDB, Ollama*

- Built a document question-answering application supporting PDF, DOCX, and TXT
  ingestion with token-aware chunking and local embedding generation.
- Implemented persistent semantic retrieval with document-level metadata filtering
  and local Qwen inference through an LCEL prompt/model/parser pipeline.
- Developed a responsive React workspace for uploads, document selection, chat,
  and source inspection; fixed a concurrent database initialization failure and
  added regression coverage.

## Short version

Built a local RAG document assistant using FastAPI, React, ChromaDB, and Ollama,
with token-aware chunking, semantic retrieval, document filtering, and inspectable
source passages.

## Interview discussion points

- Trace a file from upload through parsing, chunking, embeddings, and persistence.
- Explain why character length does not guarantee a model's token limit.
- Explain the difference between the embedding model and the generative model.
- Show how a metadata filter changes the eligible search records.
- Distinguish cosine distance, retrieved context, and actual answer correctness.
- Describe why `lru_cache` did not serialize the initial database construction,
  and how the lock plus concurrent regression test address that failure.
- Explain current limitations: independent questions, unverified citations,
  duplicate uploads, and lack of quantitative evaluation.

Do not claim production scale, a deployed service, conversation memory, streaming,
hybrid search, reranking, guaranteed citations, or measured quality improvements
until those features and evidence exist.
