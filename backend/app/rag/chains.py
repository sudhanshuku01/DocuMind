from langchain_core.output_parsers import StrOutputParser

from app.llm.llm_service import get_llm
from app.rag.prompts import RAG_PROMPT
from app.retrieval.retriever import retrieve_chunks


def answer_question(
    question: str,
    top_k: int = 3,
    document_id: str | None = None,
) -> dict:
    matches = retrieve_chunks(
        question=question,
        top_k=top_k,
        document_id=document_id,
    )

    if not matches:
        return {
            "answer": "No matching document chunks were found.",
            "sources": [],
        }

    context_parts = []
    sources = []

    for index, match in enumerate(matches, start=1):
        metadata = match["metadata"]
        source_name = metadata["source"]

        passage = f"[{index}] Source: {source_name}\n" f"{match['page_content']}"

        context_parts.append(passage)

        sources.append(
            {
                "citation": f"[{index}]",
                "chunk_id": match["chunk_id"],
                "metadata": metadata,
                "page_content": match["page_content"],
            }
        )

    context = "\n\n".join(context_parts)

    chain = RAG_PROMPT | get_llm() | StrOutputParser()

    answer = chain.invoke(
        {
            "context": context,
            "question": question,
        }
    )

    return {
        "answer": answer,
        "sources": sources,
    }
