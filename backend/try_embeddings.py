"""Inspect the shape of locally generated text embeddings."""

from app.embeddings.embedding_service import embed_texts


def main():
    texts = [
        "Machine learning learns patterns from data.",
        "Neural networks are used in deep learning.",
    ]
    vectors = embed_texts(texts)

    print("Number of input texts:", len(texts))
    print("Number of embeddings:", len(vectors))

    for index, vector in enumerate(vectors, start=1):
        print(f"Embedding {index} dimensions:", len(vector))
        print(f"Embedding {index} first five values:", vector[:5])


if __name__ == "__main__":
    main()
