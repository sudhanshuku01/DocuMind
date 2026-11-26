# Testing and demo guide

## Automated checks

From the repository root:

```bash
source backend/.venv/bin/activate
cd backend
python -m unittest discover -s tests -v
```

The suite checks:

- TXT source metadata, BOM handling, whitespace rejection, and invalid encoding.
- DOCX text extraction and invalid archives.
- Rejection of PDFs with no extractable text.
- Health responses, question validation, and unsupported/empty uploads.
- Grouping stored chunks into documents and matching aggregate statistics.
- Skipping the language model when retrieval returns no passages.
- Concurrent first initialization of a real Chroma collection.

Tests isolate database writes under temporary directories. They do not delete or
modify `backend/chroma_db/` and do not download embedding or chat models.
They are not an answer-quality benchmark.

Frontend build check:

```bash
cd frontend
npm ci
npm run build
```

The GitHub Actions workflow runs the backend suite and frontend build. Hosted CI
results become available only after the repository is pushed and the workflow runs.

## Manual end-to-end demo

Start Ollama, FastAPI, and Vite using the root README. The bundled store policies
are fictional fixtures, not real business policies. Upload each sample once.

| Selected source | Question | Expected fact or behavior |
| --- | --- | --- |
| Cedar | How many days after delivery can I return an unused item? | 30 calendar days |
| Maple | How many days after delivery can I return an unused item? | 7 calendar days |
| Cedar | What order amount qualifies for free standard delivery? | At least 1500 rupees |
| Maple | What order amount qualifies for free standard delivery? | At least 2500 rupees |
| Cedar | How long does an approved refund take after inspection? | Five business days |
| Maple | How long does an approved refund take after inspection? | Ten business days |
| Astronomy | Approximately how long does the lunar phase cycle take? | About 29.5 days |
| Astronomy | Which lunar phases are useful for observing craters? | First-quarter or last-quarter |
| Cedar | Who is the CEO of Cedar Store? | Acknowledges missing information |

For each generated answer, inspect its sources. A citation label must exist in
the returned source list, and the cited text should support the specific claim.
The system does not automatically verify that support.

### Document-filter checks through `/docs`

1. Get IDs from `GET /documents`.
2. Send the same returns question to `/search` with Cedar's ID, then Maple's ID.
3. Verify every returned match has the requested document ID and filename.
4. Send `document_id: "nonexistent-document"`; expect an empty match list.
5. Omit `document_id` to search across all stored documents.

### Persistence and interface checks

1. Record `/documents/stats` before and after an upload. The increase should equal
   the upload response's `chunk_count`.
2. Restart FastAPI and confirm the document inventory and chunk count persist.
3. Check filename search, source-panel selection, answer copying, and new chat.
4. Test a narrow viewport: the library should open from the menu, and the sources
   panel should close without blocking the composer.
5. Stop Ollama and ask a question with relevant stored chunks. The app should
   display an error instead of presenting a fabricated successful answer.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Backend unavailable in the UI | FastAPI must be listening on port 8000; use Vite on port 5173 |
| Ollama connection error | Run `ollama serve`; verify `ollama list` includes `qwen2.5:1.5b` |
| First upload is slow | MiniLM may be downloading or loading; check the backend terminal |
| No extractable PDF text | Use selectable text; OCR and encrypted PDFs are unsupported |
| Question too long | Shorten it to fit MiniLM's token limit |
| Unexpected citations or incorrect answer | Inspect `/search`, the selected document, and the actual supplied passages |
| Chroma tenant/bindings errors from an older process | Restart FastAPI so it loads the serialized initialization fix; do not delete the database as a first response |
| Port 5173 is occupied | Stop the previous Vite server, then run `npm run dev` again |

To verify individual components from `backend/`:

```bash
python try_embeddings.py
python try_llm.py
python try_rag.py --question "What is Cedar Store return policy?"
```

For a filtered RAG example, add `--document-id` followed by an ID returned from
your own `/documents` endpoint. These scripts require the appropriate local models;
they are separate from the automated suite.

## Evaluation still to do

Build a larger question set with expected supporting passages, record retrieval
success separately from answer support, and measure end-to-end latency. Include
unanswerable questions and questions requiring multiple sources. No accuracy,
faithfulness percentage, throughput, or latency improvement is claimed yet.
