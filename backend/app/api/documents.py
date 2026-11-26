from fastapi import APIRouter, HTTPException, UploadFile

from app.embeddings.embedding_service import embed_texts
from app.ingestion.chunking import chunk_documents
from app.ingestion.loaders import load_docx, load_pdf, load_txt

from app.storage.vector_store import (
    get_collection,
    list_stored_documents,
    store_chunks,
)

router = APIRouter(
    prefix="/documents",
    tags=["Documents"],
)


@router.post("/upload")
def upload_document(file: UploadFile):
    try:
        filename = file.filename or ""
        normalized_filename = filename.lower()

        if not normalized_filename.endswith((".pdf", ".txt", ".docx")):
            raise HTTPException(
                status_code=400,
                detail="Please upload a PDF, TXT, or DOCX file.",
            )

        if file.size == 0:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is empty.",
            )

        if normalized_filename.endswith(".pdf"):
            documents = load_pdf(file.file, filename)
        elif normalized_filename.endswith(".txt"):
            documents = load_txt(file.file, filename)
        else:
            documents = load_docx(file.file, filename)

        chunks = chunk_documents(documents)

        texts = [chunk["page_content"] for chunk in chunks]
        vectors = embed_texts(texts)
        document_id = store_chunks(chunks, vectors)
        return {
            "document_id": document_id,
            "filename": filename,
            "size_bytes": file.size,
            "document_count": len(documents),
            "chunk_count": len(chunks),
            "embedding_count": len(vectors),
            "embedding_dimensions": len(vectors[0]) if vectors else 0,
            "first_embedding_preview": vectors[0][:5] if vectors else [],
            "chunks": chunks,
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    finally:
        file.file.close()


@router.get("/stats")
def document_stats():
    collection = get_collection()

    return {
        "stored_chunk_count": collection.count(),
    }


@router.get("")
def get_documents():
    documents = list_stored_documents()

    return {
        "document_count": len(documents),
        "documents": documents,
    }
