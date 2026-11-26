from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.embeddings.embedding_service import get_embedding_model


def chunk_documents(
    documents: list[dict],
    chunk_size: int = 200,
    chunk_overlap: int = 40,
) -> list[dict]:
    model = get_embedding_model()
    tokenizer = model.tokenizer

    splitter = RecursiveCharacterTextSplitter.from_huggingface_tokenizer(
        tokenizer,
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
    )

    chunks = []

    for document in documents:
        text_chunks = splitter.split_text(document["page_content"])

        for text in text_chunks:
            token_count = len(
                tokenizer.encode(
                    text,
                    add_special_tokens=True,
                    truncation=False,
                )
            )

            if token_count > model.max_seq_length:
                raise ValueError(
                    "A text chunk exceeds the embedding model's token limit."
                )

            metadata = document["metadata"].copy()
            metadata["chunk_index"] = len(chunks) + 1
            metadata["token_count"] = token_count

            chunks.append(
                {
                    "page_content": text,
                    "metadata": metadata,
                }
            )

    return chunks
