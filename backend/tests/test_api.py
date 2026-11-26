import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.main import app
from app.storage import vector_store


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def tearDown(self):
        self.client.close()

    def test_health(self):
        response = self.client.get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})

    def test_invalid_questions_and_result_limits_are_rejected(self):
        for endpoint in ("/chat", "/search"):
            for body in (
                {"question": "   "},
                {"question": "hello", "top_k": 0},
                {"question": "hello", "top_k": 11},
                {"question": "hello", "document_id": ""},
            ):
                with self.subTest(endpoint=endpoint, body=body):
                    self.assertEqual(
                        self.client.post(endpoint, json=body).status_code, 422
                    )

    def test_unsupported_and_empty_uploads_are_rejected(self):
        for filename, content, content_type in (
            ("image.png", b"not a supported document", "image/png"),
            ("empty.txt", b"", "text/plain"),
        ):
            with self.subTest(filename=filename):
                response = self.client.post(
                    "/documents/upload",
                    files={"file": (filename, content, content_type)},
                )
                self.assertEqual(response.status_code, 400)

    def test_document_list_groups_chunks_and_matches_stats(self):
        vector_store._get_cached_collection.cache_clear()
        try:
            with tempfile.TemporaryDirectory(prefix="documind-api-test-") as directory:
                with patch.object(vector_store, "CHROMA_PATH", Path(directory)):
                    collection = vector_store.get_collection()
                    collection.add(
                        ids=["cedar:1", "cedar:2", "maple:1"],
                        documents=[
                            "Cedar returns.",
                            "Cedar delivery.",
                            "Maple returns.",
                        ],
                        metadatas=[
                            {"document_id": "cedar", "source": "cedar.txt"},
                            {"document_id": "cedar", "source": "cedar.txt"},
                            {"document_id": "maple", "source": "maple.txt"},
                        ],
                        embeddings=[[1.0, 0.0], [0.9, 0.1], [0.0, 1.0]],
                    )
                    response = self.client.get("/documents")
                    self.assertEqual(response.status_code, 200)
                    body = response.json()
                    self.assertEqual(body["document_count"], 2)
                    counts = {
                        item["document_id"]: item["chunk_count"]
                        for item in body["documents"]
                    }
                    self.assertEqual(counts, {"cedar": 2, "maple": 1})
                    self.assertEqual(
                        self.client.get("/documents/stats").json()[
                            "stored_chunk_count"
                        ],
                        3,
                    )
        finally:
            vector_store._get_cached_collection.cache_clear()

    def test_empty_retrieval_does_not_call_the_language_model(self):
        with patch("app.rag.chains.retrieve_chunks", return_value=[]):
            with patch("app.rag.chains.get_llm") as model:
                response = self.client.post(
                    "/chat", json={"question": "Where is the answer?"}
                )
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json()["sources"], [])
                self.assertEqual(
                    response.json()["answer"], "No matching document chunks were found."
                )
                model.assert_not_called()
