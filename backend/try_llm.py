"""Verify Python can communicate with the installed Ollama chat model."""

from app.llm.llm_service import get_llm


def main():
    llm = get_llm()
    messages = [
        ("system", "You are a helpful teacher. Answer in one short sentence."),
        ("human", "What is retrieval-augmented generation?"),
    ]

    print("Sending a request to the local model...")
    response = llm.invoke(messages)
    print("Model response:")
    print(response.content)


if __name__ == "__main__":
    main()
