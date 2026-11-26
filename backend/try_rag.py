"""Run a RAG question after uploading a sample document through the app."""

import argparse

from app.rag.chains import answer_question


def main():
    parser = argparse.ArgumentParser(description="Ask a question of stored documents.")
    parser.add_argument(
        "--question",
        default="How many days after delivery can I return an unused item?",
    )
    parser.add_argument(
        "--document-id",
        default=None,
        help="Optional document ID from GET /documents. Omit to search all documents.",
    )
    args = parser.parse_args()

    result = answer_question(
        question=args.question,
        top_k=2,
        document_id=args.document_id,
    )

    print("Answer:")
    print(result["answer"])
    print("\nRetrieved sources:")

    for source in result["sources"]:
        print(
            source["citation"],
            source["metadata"]["source"],
            source["chunk_id"],
        )


if __name__ == "__main__":
    main()
