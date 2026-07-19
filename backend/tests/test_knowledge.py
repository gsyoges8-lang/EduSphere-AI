import os
import sys
import shutil
import json
import asyncio
from datetime import datetime, timezone

# Add backend directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi.testclient import TestClient
from app.main import app
import app.api.v1.routes.knowledge as knowledge_route
from app.services.embedding_service import BaseEmbeddingService
from app.services.vector_service import VectorService

# Define mock embedding service
class MockEmbeddingService(BaseEmbeddingService):
    async def get_embedding(self, text: str, task_type: str = "RETRIEVAL_DOCUMENT") -> list:
        # Bag-of-words style deterministic mock embedding
        import random
        import math
        words = text.lower().split()
        if not words:
            words = [text.lower()]
        
        vector = [0.0] * 768
        for word in set(words): # Use set to avoid repeating words dominating too much
            random.seed(abs(hash(word)))
            word_vector = [random.uniform(-1.0, 1.0) for _ in range(768)]
            for idx in range(768):
                vector[idx] += word_vector[idx]
        
        # Normalize to unit vector
        magnitude = math.sqrt(sum(x * x for x in vector))
        if magnitude > 0:
            vector = [x / magnitude for x in vector]
        else:
            vector = [0.0] * 768
        return vector

    async def get_embeddings(self, texts: list, task_type: str = "RETRIEVAL_DOCUMENT") -> list:
        return [await self.get_embedding(t, task_type) for t in texts]

# Override the embedding service with the mock for testing
knowledge_route._embedding_service = MockEmbeddingService()

class MockStudyWorkspaceService:
    async def generate_workspace(self, document_id: str, force: bool = False) -> dict:
        return {"document_id": document_id, "mocked": True}

knowledge_route._workspace_service = MockStudyWorkspaceService()

# Helper to create mock processed documents
def create_mock_processed_document(doc_id: str, title: str, paragraphs: list):
    from app.core.constants import PROCESSED_DIR
    os.makedirs(PROCESSED_DIR, exist_ok=True)
    
    pages = []
    for idx, para in enumerate(paragraphs):
        # We put each paragraph on its own page
        words = len(para.split())
        chars = len(para)
        pages.append({
            "page": idx + 1,
            "text": para,
            "characters": chars,
            "words": words,
            "text_length": chars
        })
        
    doc_json = {
        "document_id": doc_id,
        "filename": f"{doc_id}.pdf",
        "metadata": {
            "title": title,
            "total_pages": len(paragraphs),
            "estimated_reading_time_minutes": round(sum(p["words"] for p in pages) / 200.0, 2)
        },
        "pages": pages,
        "processed_at": datetime.now(timezone.utc).isoformat(),
        "processing_version": "1.0.0",
        "processing_time": 0.05
    }
    
    path = os.path.join(PROCESSED_DIR, f"{doc_id}.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(doc_json, f, ensure_ascii=False, indent=2)
    return path

def test_knowledge_engine():
    print("Starting Knowledge Engine automated tests...")
    
    # 1. Setup mock processed documents
    doc1_id = "doc1_test_uuid"
    doc2_id = "doc2_test_uuid"
    
    # Create paragraphs that are at least 300 words to test the chunking
    # Paragraph 1 of Doc 1: ~350 words
    para1 = " ".join(["EduSphere is an artificial intelligence platform designed to improve learning outcomes."] * 50)
    # Paragraph 2 of Doc 1: ~350 words
    para2 = " ".join(["It processes textbooks, slides, and lecture notes into interactive modules."] * 50)
    
    # Create paragraphs for Doc 2
    # Paragraph 1 of Doc 2: ~350 words
    para3 = " ".join(["Mitochondria are double-membraned organelles found in most eukaryotic organisms."] * 50)
    
    create_mock_processed_document(doc1_id, "Platform Overview", [para1, para2])
    create_mock_processed_document(doc2_id, "Cellular Biology", [para3])
    
    client = TestClient(app)
    
    # Clean up vectors directory if it exists to ensure a fresh test
    from app.core.constants import VECTORS_DIR, CHUNKS_DIR
    if os.path.exists(VECTORS_DIR):
        print(f"Cleaning existing vectors directory: {VECTORS_DIR}")
        shutil.rmtree(VECTORS_DIR, ignore_errors=True)
    if os.path.exists(CHUNKS_DIR):
        print(f"Cleaning chunks directory: {CHUNKS_DIR}")
        shutil.rmtree(CHUNKS_DIR, ignore_errors=True)
        
    # Test 1: Indexing Document 1
    print("\n--- Test 1: Indexing Document 1 ---")
    response = client.post(f"/api/v1/index/{doc1_id}")
    assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    data = response.json()
    assert data["success"] is True
    assert data["document_id"] == doc1_id
    assert data["chunks_count"] > 0
    print(f"Success! Document 1 indexed with {data['chunks_count']} chunks.")
    
    # Verify chunks file exists
    chunk_file_path = os.path.join(CHUNKS_DIR, f"{doc1_id}.json")
    assert os.path.exists(chunk_file_path), "Chunk JSON file not created"
    with open(chunk_file_path, "r", encoding="utf-8") as f:
        chunk_data = json.load(f)
        assert chunk_data["document_id"] == doc1_id
        assert len(chunk_data["chunks"]) == data["chunks_count"]
        # Verify metadata preservation on chunk
        first_chunk = chunk_data["chunks"][0]
        assert "document_id" in first_chunk
        assert "chunk_id" in first_chunk
        assert "chunk_index" in first_chunk
        assert "page_number" in first_chunk
        assert "word_count" in first_chunk
        assert "character_count" in first_chunk
        assert "chunk_text" in first_chunk
        
    # Test 2: Duplicate Indexing (Idempotency)
    print("\n--- Test 2: Duplicate Indexing (Idempotency) ---")
    response_dup = client.post(f"/api/v1/index/{doc1_id}")
    assert response_dup.status_code == 200
    data_dup = response_dup.json()
    assert data_dup["success"] is True
    assert data_dup["chunks_count"] == data["chunks_count"]
    
    # Let's inspect vector db count
    vector_service = VectorService()
    count_after_dup = vector_service.collection.count()
    assert count_after_dup == data["chunks_count"], f"Expected {data['chunks_count']} vector IDs, got {count_after_dup} (duplicate items created)"
    print(f"Success! ChromaDB contains exactly {count_after_dup} chunks, preventing duplicate indexing.")
    
    # Test 3: Indexing Document 2 (Multiple Documents)
    print("\n--- Test 3: Indexing Document 2 ---")
    response_doc2 = client.post(f"/api/v1/index/{doc2_id}")
    assert response_doc2.status_code == 200
    data_doc2 = response_doc2.json()
    assert data_doc2["success"] is True
    print(f"Success! Document 2 indexed with {data_doc2['chunks_count']} chunks.")
    
    total_expected = count_after_dup + data_doc2["chunks_count"]
    total_actual = vector_service.collection.count()
    assert total_actual == total_expected, f"Expected total vectors {total_expected}, got {total_actual}"
    print(f"Success! ChromaDB holds chunks for both documents: total {total_actual} chunks.")
    
    # Test 4: Semantic Search
    print("\n--- Test 4: Semantic Search ---")
    # Search all documents
    search_payload = {
        "query": "artificial intelligence platform",
        "n_results": 5
    }
    response_search = client.post("/api/v1/search", json=search_payload)
    assert response_search.status_code == 200
    search_results = response_search.json()
    assert len(search_results) > 0
    print(f"Search results count: {len(search_results)}")
    print(f"Top match similarity score: {search_results[0]['similarity_score']}")
    assert search_results[0]["document_id"] == doc1_id, "Query should match Document 1"
    
    # Search biology query (should match doc 2)
    search_payload_bio = {
        "query": "mitochondria cellular biology organelle",
        "n_results": 5
    }
    response_search_bio = client.post("/api/v1/search", json=search_payload_bio)
    assert response_search_bio.status_code == 200
    search_results_bio = response_search_bio.json()
    assert len(search_results_bio) > 0
    assert search_results_bio[0]["document_id"] == doc2_id, "Query should match Document 2"
    
    # Test search with filter
    search_payload_filter = {
        "query": "mitochondria cellular biology",
        "document_ids": [doc1_id], # Filter out doc 2
        "n_results": 5
    }
    response_search_filter = client.post("/api/v1/search", json=search_payload_filter)
    assert response_search_filter.status_code == 200
    search_results_filter = response_search_filter.json()
    # All results must be from doc 1
    for r in search_results_filter:
        assert r["document_id"] == doc1_id, f"Found unexpected document {r['document_id']} in filtered results"
    print("Success! Filtered search results correctly restricted to specified document IDs.")
    
    # Test 5: Persistence after restart
    print("\n--- Test 5: Persistence after restart ---")
    # Instantiate a new VectorService to mimic server restart
    new_vector_service = VectorService()
    assert new_vector_service.collection.count() == total_actual, "ChromaDB count changed after restart"
    print(f"Success! ChromaDB holds {new_vector_service.collection.count()} vectors after restart.")
    
    # Clean up mock generated processed and chunk files
    from app.core.constants import PROCESSED_DIR, CHUNKS_DIR
    os.remove(os.path.join(PROCESSED_DIR, f"{doc1_id}.json"))
    os.remove(os.path.join(PROCESSED_DIR, f"{doc2_id}.json"))
    os.remove(os.path.join(CHUNKS_DIR, f"{doc1_id}.json"))
    os.remove(os.path.join(CHUNKS_DIR, f"{doc2_id}.json"))
    print("Cleaned up temporary test documents.")
    
    print("\nALL AUTOMATED TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    test_knowledge_engine()
