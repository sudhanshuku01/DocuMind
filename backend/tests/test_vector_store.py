import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Barrier
from unittest.mock import patch

from app.storage import vector_store


class CollectionInitializationTests(unittest.TestCase):
    def test_concurrent_first_requests_share_a_ready_collection(self):
        """Exercise real Chroma initialization without touching the user's DB."""
        vector_store._get_cached_collection.cache_clear()

        try:
            with tempfile.TemporaryDirectory(
                prefix="documind-chroma-test-"
            ) as directory:
                with patch.object(vector_store, "CHROMA_PATH", Path(directory)):
                    start = Barrier(8)

                    def first_request(_):
                        start.wait(timeout=10)
                        collection = vector_store.get_collection()
                        return collection, collection.count()

                    with ThreadPoolExecutor(max_workers=8) as pool:
                        results = list(pool.map(first_request, range(8)))

                    first_collection = results[0][0]
                    for collection, count in results:
                        self.assertIs(collection, first_collection)
                        self.assertEqual(count, 0)

                    # Confirm the shared object is usable after initialization.
                    first_collection.add(
                        ids=["initialization-check"],
                        documents=["A test passage."],
                        metadatas=[{"source": "test.txt", "document_id": "test"}],
                        embeddings=[[1.0, 0.0, 0.0]],
                    )
                    self.assertEqual(vector_store.get_collection().count(), 1)
        finally:
            vector_store._get_cached_collection.cache_clear()


if __name__ == "__main__":
    unittest.main()
