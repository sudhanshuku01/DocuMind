from functools import lru_cache

from langchain_ollama import ChatOllama

MODEL_NAME = "qwen2.5:1.5b"
OLLAMA_BASE_URL = "http://localhost:11434"


@lru_cache(maxsize=1)
def get_llm() -> ChatOllama:
    return ChatOllama(
        model=MODEL_NAME,
        base_url=OLLAMA_BASE_URL,
        temperature=0,
        num_predict=256,
    )
