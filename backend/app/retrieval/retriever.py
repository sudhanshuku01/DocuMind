from app.embeddings.embedding_service import (
    embed_texts,
    get_embedding_model,
)
from app.storage.vector_store import get_collection


def retrieve_chunks(
    question: str,
    top_k: int = 3,
    document_id: str | None = None,
) -> list[dict]:
    model = get_embedding_model()

    question_tokens = model.tokenizer.encode(
        question,
        add_special_tokens=True,
        truncation=False,
    )

    if len(question_tokens) > model.max_seq_length:
        raise ValueError("The question is too long. Please use a shorter question.")

    collection = get_collection()
    stored_count = collection.count()

    if stored_count == 0:
        return []

    metadata_filter = None

    if document_id is not None:
        metadata_filter = {
            "document_id": {
                "$eq": document_id,
            }
        }

    question_vector = embed_texts([question])[0]

    results = collection.query(
        query_embeddings=[question_vector],
        n_results=min(top_k, stored_count),
        where=metadata_filter,
        include=["documents", "metadatas", "distances"],
    )

    matches = []

    for index, chunk_id in enumerate(results["ids"][0]):
        matches.append(
            {
                "rank": index + 1,
                "chunk_id": chunk_id,
                "page_content": results["documents"][0][index],
                "metadata": results["metadatas"][0][index],
                "distance": results["distances"][0][index],
            }
        )

    return matches
