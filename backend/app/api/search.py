from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from app.retrieval.retriever import retrieve_chunks

router = APIRouter(
    prefix="/search",
    tags=["Search"],
)


class SearchRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    question: str = Field(min_length=1, max_length=2000)
    top_k: int = Field(default=3, ge=1, le=10)
    document_id: str | None = Field(
        default=None,
        min_length=1,
        max_length=100,
    )


@router.post("")
def search_documents(request: SearchRequest):
    try:
        matches = retrieve_chunks(
            question=request.question,
            top_k=request.top_k,
            document_id=request.document_id,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    return {
        "question": request.question,
        "document_id": request.document_id,
        "match_count": len(matches),
        "matches": matches,
    }
