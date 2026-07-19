import os
import sys
import json
from datetime import datetime, timezone

# Add backend directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi.testclient import TestClient
from app.main import app
import app.api.v1.routes.chat as chat_route
from app.services.embedding_service import BaseEmbeddingService
from app.services.vector_service import VectorService
from app.services.study_workspace_service import StudyWorkspaceService
from app.services.tutor_service import TutorService

client = TestClient(app)

# 1. Mock services
class MockEmbeddingService(BaseEmbeddingService):
    async def get_embedding(self, text: str, task_type: str = "RETRIEVAL_DOCUMENT") -> list:
        return [0.1] * 768

    async def get_embeddings(self, texts: list, task_type: str = "RETRIEVAL_DOCUMENT") -> list:
        return [[0.1] * 768 for _ in texts]

class MockVectorService(VectorService):
    def __init__(self):
        # Do not initialize chromadb client to avoid file creation
        pass
    
    def query(self, query_embedding: list, n_results: int = 5, document_ids: list = None) -> list:
        return [
            {
                "document_id": "test_doc_uuid",
                "chunk_id": "chunk_0_uuid",
                "page_number": 3,
                "similarity_score": 0.95,
                "chunk_text": "Mitochondria generates ATP for the cell."
            }
        ]

class MockStudyWorkspaceService(StudyWorkspaceService):
    def __init__(self):
        pass
        
    async def generate_workspace(self, document_id: str, force: bool = False) -> dict:
        return {
            "document_id": document_id,
            "executive_summary": "Unified Mock Summary of textbook.",
            "key_concepts": ["Concept A", "Concept B"],
            "important_definitions": [],
            "learning_objectives": [],
            "important_topics": [],
            "potential_exam_questions": [],
            "revision_notes": "Mock Revision notes.",
            "estimated_difficulty": "Medium",
            "estimated_study_time": "2 hours",
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "total_chunks_processed": 10,
            "total_words_processed": 3000
        }

class MockTutorService(TutorService):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.call_count = 0
        self.last_prompt = None

    async def _call_gemini_tutor(self, prompt: str, schema: dict) -> dict:
        # Instead of calling real Gemini API, return mock tutor response
        return {
            "answer": "Mitochondria are the powerhouse of the cell, synthesizing ATP.",
            "page_numbers": [3],
            "related_concepts": ["ATP synthesis", "Cell organelles"],
            "confidence_score": 0.95,
            "follow_up_questions": [
                "What is ATP?",
                "How many membranes do mitochondria have?",
                "Where does cellular respiration happen?"
            ]
        }

# Override chat route dependency singleton with mock dependencies
mock_tutor = MockTutorService(
    embedding_service=MockEmbeddingService(),
    vector_service=MockVectorService(),
    workspace_service=MockStudyWorkspaceService(),
    api_key="mock_key"
)

# Replace the _call_gemini execution flow in MockTutorService with a dummy handler
async def dummy_client_post(*args, **kwargs):
    # Dummy mock response returned from Gemini endpoint simulation
    class DummyResponse:
        status_code = 200
        def json(self):
            return {
                "candidates": [
                    {
                        "content": {
                            "parts": [
                                {
                                    "text": json.dumps({
                                        "answer": "Mitochondria are the powerhouse of the cell, synthesizing ATP.",
                                        "page_numbers": [3],
                                        "related_concepts": ["ATP synthesis", "Cell organelles"],
                                        "confidence_score": 0.95,
                                        "follow_up_questions": [
                                            "What is ATP?",
                                            "How many membranes do mitochondria have?",
                                            "Where does cellular respiration happen?"
                                        ]
                                    })
                                }
                            ]
                        }
                    }
                ]
            }
    return DummyResponse()

mock_tutor.client.post = dummy_client_post
chat_route._tutor_service = mock_tutor

def test_tutor_pipeline():
    print("\nStarting AI Tutor API automated tests...")

    # Test 1: Chat interaction endpoint POST /api/v1/chat
    print("\n--- Test 1: POST /api/v1/chat ---")
    payload = {
        "message": "What is the function of Mitochondria?",
        "document_id": "test_doc_uuid"
    }
    response = client.post("/api/v1/chat", json=payload)
    print(f"Status Code: {response.status_code}")
    assert response.status_code == 200
    
    data = response.json()
    print(f"Tutor Answer: {data['answer']}")
    print(f"Citations (Page Numbers): {data['page_numbers']}")
    print(f"Related Concepts: {data['related_concepts']}")
    print(f"Confidence score: {data['confidence_score']}")
    print(f"Follow up questions: {data['follow_up_questions']}")
    
    assert data["answer"] == "Mitochondria are the powerhouse of the cell, synthesizing ATP."
    assert data["page_numbers"] == [3]
    assert len(data["follow_up_questions"]) == 3
    assert data["confidence_score"] == 0.95

    # Test 2: Memory retention check
    print("\n--- Test 2: Memory Retention ---")
    assert len(mock_tutor.memory["test_doc_uuid"]) == 2
    assert mock_tutor.memory["test_doc_uuid"][0]["role"] == "user"
    assert mock_tutor.memory["test_doc_uuid"][1]["role"] == "model"
    print("Success! Conversation exchange successfully appended to memory cache.")

    # Test 3: Clear Chat memory endpoint POST /api/v1/chat/clear/{document_id}
    print("\n--- Test 3: POST /api/v1/chat/clear/{document_id} ---")
    clear_resp = client.post("/api/v1/chat/clear/test_doc_uuid")
    print(f"Clear Status Code: {clear_resp.status_code}")
    assert clear_resp.status_code == 200
    assert len(mock_tutor.memory["test_doc_uuid"]) == 0
    print("Success! Conversation history successfully wiped.")

    print("\nALL AI TUTOR TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    test_tutor_pipeline()
