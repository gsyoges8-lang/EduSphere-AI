import os
import sys
import shutil
import json
from datetime import datetime, timezone

# Add backend directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi.testclient import TestClient
from app.main import app
import app.api.v1.routes.knowledge as knowledge_route
from app.services.embedding_service import BaseEmbeddingService
from app.services.study_workspace_service import StudyWorkspaceService

# 1. Define mock embedding service
class MockEmbeddingService(BaseEmbeddingService):
    async def get_embedding(self, text: str, task_type: str = "RETRIEVAL_DOCUMENT") -> list:
        return [0.1] * 768

    async def get_embeddings(self, texts: list, task_type: str = "RETRIEVAL_DOCUMENT") -> list:
        return [[0.1] * 768 for _ in texts]

# Override the embedding service with the mock
knowledge_route._embedding_service = MockEmbeddingService()

# 2. Define Mock StudyWorkspaceService
class MockStudyWorkspaceService(StudyWorkspaceService):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.call_count = 0
        self.last_prompt = None
        self.word_threshold = 15000  # Default, can be overridden in tests

    async def _call_gemini(self, prompt: str, schema: dict) -> dict:
        self.call_count += 1
        self.last_prompt = prompt
        
        # Identify response schema type by looking at schema properties
        if "executive_summary" in schema.get("properties", {}):
            # Final unified study workspace
            return {
                "executive_summary": "Unified Mock Summary of the study material.",
                "key_concepts": ["Mock Concept A", "Mock Concept B"],
                "important_definitions": [
                    {"term": "Mock Term A", "definition": "Mock Definition A"}
                ],
                "learning_objectives": ["Mock Objective A"],
                "important_topics": ["Mock Topic A"],
                "potential_exam_questions": ["Mock Question A?"],
                "revision_notes": "Unified Mock Detailed revision notes.",
                "estimated_difficulty": "Medium",
                "estimated_study_time": "2 hours"
            }
        else:
            # Batch partial workspace
            return {
                "key_concepts": ["Batch Concept"],
                "important_definitions": [
                    {"term": "Batch Term", "definition": "Batch Definition"}
                ],
                "learning_objectives": ["Batch Objective"],
                "important_topics": ["Batch Topic"],
                "potential_exam_questions": ["Batch Question?"],
                "revision_notes": "Batch revision notes."
            }

# Override workspace service
mock_workspace_service = MockStudyWorkspaceService()
knowledge_route._workspace_service = mock_workspace_service

def create_mock_processed_document(doc_id: str, paragraphs: list):
    from app.core.constants import PROCESSED_DIR
    os.makedirs(PROCESSED_DIR, exist_ok=True)
    
    pages = []
    for idx, para in enumerate(paragraphs):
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
            "title": f"Doc Title {doc_id}",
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

def test_study_workspace():
    print("Starting AI Study Workspace automated tests...")
    
    client = TestClient(app)
    doc_id = "workspace_test_uuid"
    
    # Generate mock paragraphs (~350 words total)
    para1 = " ".join(["Education is the key to unlocking potential and creating opportunities."] * 25)
    para2 = " ".join(["Technology integrates learning methods, providing remote access to students."] * 25)
    create_mock_processed_document(doc_id, [para1, para2])
    
    # Cleanup storage/workspaces to ensure fresh tests
    from app.services.study_workspace_service import WORKSPACES_DIR
    from app.core.constants import VECTORS_DIR, CHUNKS_DIR
    shutil.rmtree(WORKSPACES_DIR, ignore_errors=True)
    shutil.rmtree(VECTORS_DIR, ignore_errors=True)
    shutil.rmtree(CHUNKS_DIR, ignore_errors=True)
    
    # Test 1: Automatic Workspace Generation on Indexing
    print("\n--- Test 1: Automatic Workspace Generation on Indexing ---")
    mock_workspace_service.call_count = 0
    response = client.post(f"/api/v1/index/{doc_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    
    # Verify that workspace file exists and contains metadata fields
    workspace_file = os.path.join(WORKSPACES_DIR, f"{doc_id}.json")
    assert os.path.exists(workspace_file), "Workspace cache file not created"
    
    with open(workspace_file, "r", encoding="utf-8") as f:
        ws_data = json.load(f)
        assert ws_data["document_id"] == doc_id
        assert ws_data["executive_summary"] == "Unified Mock Summary of the study material."
        assert ws_data["estimated_difficulty"] == "Medium"
        assert ws_data["estimated_study_time"] == "2 hours"
        assert ws_data["total_chunks_processed"] == data["chunks_count"]
    
    assert mock_workspace_service.call_count == 1, f"Expected 1 call to Gemini, got {mock_workspace_service.call_count}"
    print("Success! Workspace generated immediately after document was indexed.")

    # Test 2: Caching Verification (Do not regenerate)
    print("\n--- Test 2: Caching Verification ---")
    # Index again with force_regenerate=False
    mock_workspace_service.call_count = 0
    response_cache = client.post(f"/api/v1/index/{doc_id}?force_regenerate=false")
    assert response_cache.status_code == 200
    
    # Verify that Gemini was not called (call_count should be 0 because it loaded from cache)
    assert mock_workspace_service.call_count == 0, f"Expected 0 calls due to caching, got {mock_workspace_service.call_count}"
    print("Success! Workspace loaded from cache without calling Gemini.")

    # Test 3: Force Regeneration behavior
    print("\n--- Test 3: Force Regeneration Behavior ---")
    mock_workspace_service.call_count = 0
    response_force = client.post(f"/api/v1/index/{doc_id}?force_regenerate=true")
    assert response_force.status_code == 200
    
    # Verify that Gemini was called again
    assert mock_workspace_service.call_count == 1, f"Expected 1 call due to force override, got {mock_workspace_service.call_count}"
    print("Success! Workspace regenerated when force_regenerate was requested.")

    # Test 4: Workspace Retrieval using GET endpoint
    print("\n--- Test 4: Retrieval using GET endpoint ---")
    response_get = client.get(f"/api/v1/workspace/{doc_id}")
    assert response_get.status_code == 200
    get_data = response_get.json()
    assert get_data["document_id"] == doc_id
    assert get_data["executive_summary"] == "Unified Mock Summary of the study material."
    assert get_data["key_concepts"] == ["Mock Concept A", "Mock Concept B"]
    print("Success! Workspace successfully retrieved from GET endpoint.")
    
    # Retrieve non-existent workspace (should return 404)
    response_404 = client.get("/api/v1/workspace/non_existent_doc_id")
    assert response_404.status_code == 404
    print("Success! GET returns 404 for non-existent workspace.")

    # Test 5: Map-Reduce Batching and Merging for Large Documents
    print("\n--- Test 5: Map-Reduce Batching and Merging (Large Documents) ---")
    large_doc_id = "large_workspace_test_uuid"
    
    # Let's set word threshold of the service to 100 words so that we trigger Map-Reduce easily
    mock_workspace_service.word_threshold = 100
    
    # Generate paragraphs (~700 words total, yielding exactly 2 chunks of ~350 words each)
    l_para1 = " ".join(["Science is the pursuit and application of knowledge and understanding of the natural world."] * 25)
    l_para2 = " ".join(["Experimentation helps test hypotheses, validating data and leading to discoveries."] * 35)
    create_mock_processed_document(large_doc_id, [l_para1, l_para2])
    
    # Index large document
    mock_workspace_service.call_count = 0
    response_large = client.post(f"/api/v1/index/{large_doc_id}")
    assert response_large.status_code == 200
    
    # Let's check how many times Gemini was called.
    # Chunks are split into batches. Since word threshold is 100, and paragraphs are indexed,
    # each chunk will form its own batch.
    # So we have 2 batches:
    # - Batch 1 -> generate partial workspace (call 1)
    # - Batch 2 -> generate partial workspace (call 2)
    # - Merge step -> generate final workspace (call 3)
    # Total calls should be 3!
    assert mock_workspace_service.call_count == 3, f"Expected 3 calls (2 map + 1 reduce), got {mock_workspace_service.call_count}"
    
    # Verify the merged workspace exists and has unified content
    large_workspace_file = os.path.join(WORKSPACES_DIR, f"{large_doc_id}.json")
    assert os.path.exists(large_workspace_file)
    with open(large_workspace_file, "r", encoding="utf-8") as f:
        large_ws_data = json.load(f)
        assert large_ws_data["executive_summary"] == "Unified Mock Summary of the study material."
        assert large_ws_data["total_chunks_processed"] == 2
        
    print("Success! Map-Reduce batching and merging logic worked perfectly.")

    # Clean up mock documents
    from app.core.constants import PROCESSED_DIR
    os.remove(os.path.join(PROCESSED_DIR, f"{doc_id}.json"))
    os.remove(os.path.join(PROCESSED_DIR, f"{large_doc_id}.json"))
    os.remove(os.path.join(CHUNKS_DIR, f"{doc_id}.json"))
    os.remove(os.path.join(CHUNKS_DIR, f"{large_doc_id}.json"))
    shutil.rmtree(WORKSPACES_DIR, ignore_errors=True)
    print("Cleaned up temporary test workspace files.")
    
    print("\nALL WORKSPACE TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    test_study_workspace()
