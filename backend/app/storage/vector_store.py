from functools import lru_cache
from pathlib import Path
from threading import Lock
from uuid import uuid4

import chromadb

BACKEND_DIR = Path(__file__).resolve().parents[2]
CHROMA_PATH = BACKEND_DIR / "chroma_db"
COLLECTION_NAME = "documind_minilm_v1"
_collection_lock = Lock()


def get_collection():
    # lru_cache can execute concurrent cache misses. Lock before consulting the
    # cache so no request sees Chroma's partially initialized shared system.
    with _collection_lock:
        return _get_cached_collection()


@lru_cache(maxsize=1)
def _get_cached_collection():
    client = chromadb.PersistentClient(
        path=str(CHROMA_PATH),
    )

    return client.get_or_create_collection(
        name=COLLECTION_NAME,
        embedding_function=None,
        configuration={
            "hnsw": {
                "space": "cosine",
            }
        },
    )


def store_chunks(
    chunks: list[dict],
    vectors: list[list[float]],
) -> str:
    if not chunks:
        raise ValueError("There are no chunks to store.")

    if len(chunks) != len(vectors):
        raise ValueError("Every chunk must have one embedding.")

    collection = get_collection()
    document_id = str(uuid4())

    ids = []
    texts = []
    metadatas = []

    for index, chunk in enumerate(chunks, start=1):
        ids.append(f"{document_id}:{index}")
        texts.append(chunk["page_content"])

        metadata = chunk["metadata"].copy()
        metadata["document_id"] = document_id
        metadatas.append(metadata)

    collection.add(
        ids=ids,
        documents=texts,
        metadatas=metadatas,
        embeddings=vectors,
    )

    return document_id


def list_stored_documents() -> list[dict]:
    collection = get_collection()

    records = collection.get(
        include=["metadatas"],
    )

    documents_by_id = {}

    for metadata in records["metadatas"] or []:
        if not metadata or "document_id" not in metadata:
            continue

        document_id = metadata["document_id"]

        if document_id not in documents_by_id:
            documents_by_id[document_id] = {
                "document_id": document_id,
                "filename": metadata["source"],
                "chunk_count": 0,
            }

        documents_by_id[document_id]["chunk_count"] += 1

    return list(documents_by_id.values())
