# Roadmap

The current baseline works locally. Tasks below are planned work, not completed
features, and can be delivered as small commits with corresponding documentation.

## Current baseline

- [x] PDF, DOCX, and TXT ingestion with source metadata
- [x] Token-aware recursive chunking and local normalized embeddings
- [x] Persistent vector storage and document inventory
- [x] Semantic retrieval with optional document filtering
- [x] Local Qwen answer generation with a grounding/citation prompt
- [x] React workspace and source inspection
- [x] Database initialization race fix and regression test
- [x] Setup documentation, sample fixtures, and automated checks

## Next priorities

- [ ] Content hashing and duplicate-ingestion tracking
- [ ] Document deletion with clear UI behavior
- [ ] Environment-based settings and practical upload limits
- [ ] Small labeled retrieval/answer evaluation dataset and report
- [ ] Stronger citation validation and missing-information tests

## Further development

- [ ] Streaming answers
- [ ] Conversation-aware query rewriting and history
- [ ] MMR, hybrid keyword/vector retrieval, and reranking experiments
- [ ] Website ingestion
- [ ] Explicit summarization and document-comparison workflows
- [ ] Docker setup and a reviewed deployment configuration

Authentication, roles, billing, and agent orchestration are outside the current
learning scope. Preserve a reliable baseline instead of treating every planned
feature as a prerequisite to showing the project.
