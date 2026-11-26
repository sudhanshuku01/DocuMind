from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from app.rag.chains import answer_question

router = APIRouter(
    prefix="/chat",
    tags=["Chat"],
)


class ChatRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    question: str = Field(min_length=1, max_length=2000)
    top_k: int = Field(default=3, ge=1, le=10)
    document_id: str | None = Field(
        default=None,
        min_length=1,
        max_length=100,
    )


@router.post("")
def chat(request: ChatRequest):
    try:
        result = answer_question(
            question=request.question,
            top_k=request.top_k,
            document_id=request.document_id,
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    except ConnectionError as error:
        raise HTTPException(
            status_code=503,
            detail="Cannot connect to Ollama. Make sure it is running.",
        ) from error

    return {
        "question": request.question,
        "document_id": request.document_id,
        "answer": result["answer"],
        "sources": result["sources"],
    }
