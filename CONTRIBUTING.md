# Working on DocuMind

Keep changes small and understandable. This project is developed incrementally
to learn document ingestion, retrieval, local inference, and frontend integration.

## Before committing

1. Run the backend test suite from `backend/`:
   `python -m unittest discover -s tests -v`.
2. If frontend code or dependencies changed, run `npm run build` from `frontend/`.
3. For pipeline changes, manually check a supported question, a document-filtered
   question, and a missing-information question using the sample documents.
4. Update the README or roadmap when behavior changes.
5. Review `git diff` and `git status`. Do not commit virtual environments, model
   weights, local databases, credentials, or personal uploaded documents.

## Keep the repository updated

From the project root, inspect and stage only the intended files:

```bash
git status
git diff
git add path/to/changed-file
git commit -m "Describe the implemented change"
git push
```

The first push needs an `origin` remote and upstream branch. Subsequent pushes
use that upstream. Avoid broad staging when there are unrelated local changes.

Use a feature branch for larger changes:

```bash
git switch -c feature/duplicate-detection
```

No hosted model or Ollama process is needed for the automated tests. Use
temporary databases for tests that write records. Record measured evaluation
results separately from expectations in the manual demo guide.
