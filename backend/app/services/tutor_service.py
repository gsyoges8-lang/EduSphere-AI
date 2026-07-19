import os
import json
import time
from typing import List, Dict, Any, Optional
import httpx
from loguru import logger
from fastapi import HTTPException

from app.core.config import settings
from app.services.embedding_service import BaseEmbeddingService
from app.services.vector_service import VectorService
from app.services.study_workspace_service import StudyWorkspaceService

TUTOR_RESPONSE_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "answer": {
            "type": "STRING",
            "description": "The clear and concise answer to the user's question. Ground this explanation strictly on the provided textbook chunks context. Adopt a helpful tutor persona."
        },
        "page_numbers": {
            "type": "ARRAY",
            "items": {"type": "INTEGER"},
            "description": "Page numbers from the provided chunks where the answer content was cited."
        },
        "related_concepts": {
            "type": "ARRAY",
            "items": {"type": "STRING"},
            "description": "2-3 related key concepts from the study workspace that connect to this question."
        },
        "confidence_score": {
            "type": "NUMBER",
            "description": "Confidence estimate (0.0 to 1.0) of how well the provided context chunks answer the user's query."
        },
        "follow_up_questions": {
            "type": "ARRAY",
            "items": {"type": "STRING"},
            "description": "Exactly three logical, high-quality follow-up questions the student might ask next to explore this topic further."
        }
    },
    "required": ["answer", "page_numbers", "related_concepts", "confidence_score", "follow_up_questions"]
}

class TutorService:
    def __init__(
        self,
        embedding_service: BaseEmbeddingService,
        vector_service: VectorService,
        workspace_service: StudyWorkspaceService,
        api_key: Optional[str] = None
    ):
        self.embedding_service = embedding_service
        self.vector_service = vector_service
        self.workspace_service = workspace_service
        self.api_key = api_key or settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY")
        self.model = settings.GEMINI_TEXT_MODEL or os.getenv("GEMINI_TEXT_MODEL", "models/gemini-2.5-flash")
        self.client = httpx.AsyncClient(timeout=60.0)
        
        # Conversation history mapping: document_id -> list of message dicts {"role": "user"|"model", "text": "..."}
        self.memory: Dict[str, List[Dict[str, str]]] = {}

    def _get_api_key(self) -> str:
        if not self.api_key:
            logger.error("GEMINI_API_KEY is not set.")
            raise ValueError("GEMINI_API_KEY is required for the AI Tutor.")
        return self.api_key

    def clear_memory(self, document_id: str) -> None:
        if document_id in self.memory:
            self.memory[document_id] = []
            logger.info(f"Cleared tutor conversation memory for document: {document_id}")

    async def chat(self, message: str, document_id: str) -> Dict[str, Any]:
        """
        AI Tutor Pipeline:
        1. Retrieve document metadata & study workspace info for global context.
        2. Generate query embedding and query ChromaDB vector space for relevant chunks.
        3. Build prompt containing context, conversation memory history, and workspace summary.
        4. Call Gemini 1.5 Flash structured response API.
        5. Save exchange to memory and return answer + citations.
        """
        logger.info(f"AI Tutor request. Document: {document_id}, Message: '{message}'")
        
        # 1. Load Workspace context
        try:
            workspace_data = await self.workspace_service.generate_workspace(document_id)
            exec_summary = workspace_data.get("executive_summary", "")
            workspace_concepts = workspace_data.get("key_concepts", [])
        except HTTPException as he:
            if he.status_code == 503:
                raise he
            logger.warning(f"Could not load study workspace for document {document_id}: {str(he)}")
            exec_summary = "Study workspace summary unavailable."
            workspace_concepts = []
        except Exception as e:
            logger.warning(f"Could not load study workspace for document {document_id}: {str(e)}")
            exec_summary = "Study workspace summary unavailable."
            workspace_concepts = []

        # 2. Retrieve chunks (Semantic Search)
        start_search = time.perf_counter()
        query_embedding = await self.embedding_service.get_embedding(message, task_type="RETRIEVAL_QUERY")
        search_results = self.vector_service.query(
            query_embedding=query_embedding,
            n_results=4,
            document_ids=[document_id]
        )
        search_latency = time.perf_counter() - start_search
        logger.debug(f"Tutor semantic search completed in {search_latency:.4f}s. Results: {len(search_results)}")

        # 3. Format chunks context for prompt grounding
        chunks_formatted = []
        sources = []
        for idx, res in enumerate(search_results):
            c_text = res.get("chunk_text", "")
            c_page = res.get("page_number", 0)
            c_id = res.get("chunk_id", "")
            chunks_formatted.append(f"--- Segment [{idx + 1}] (Page {c_page}, Chunk ID {c_id}) ---\n{c_text}")
            sources.append({
                "chunk_id": c_id,
                "page_number": c_page,
                "chunk_text": c_text
            })
        
        context_block = "\n\n".join(chunks_formatted) if chunks_formatted else "No relevant document segment sources found."

        # 4. Retrieve and manage conversation memory
        if document_id not in self.memory:
            self.memory[document_id] = []
            
        history = self.memory[document_id]
        # Keep only last 10 messages (5 turns) of context to prevent bloat
        history = history[-10:]

        history_formatted = []
        for msg in history:
            role_label = "Student" if msg["role"] == "user" else "AI Tutor"
            history_formatted.append(f"{role_label}: {msg['text']}")
        history_block = "\n".join(history_formatted) if history_formatted else "No previous exchange history."

        # 5. Build prompt
        prompt = (
            "You are an expert AI Tutor helping a student learn their textbook material.\n"
            "Ground your answer strictly in the provided Textbook Segment Chunks. "
            "If the segments do not contain the answer, use the general Book Summary and Concepts to guide your thinking, "
            "but make it clear what is grounded and what is general assistance.\n\n"
            "--- BOOK EXECUTIVE SUMMARY ---\n"
            f"{exec_summary}\n\n"
            "--- BOOK KEY CONCEPTS ---\n"
            f"{', '.join(workspace_concepts)}\n\n"
            "--- GROUNDING TEXTBOOK SEGMENT CHUNKS ---\n"
            f"{context_block}\n\n"
            "--- CONVERSATION HISTORY WITH STUDENT ---\n"
            f"{history_block}\n\n"
            "--- CURRENT USER QUESTION ---\n"
            f"Student: {message}\n\n"
            "Generate your structured response matching the requested schema. Maintain a clean, academic, encouraging tone."
        )

        # 6. Query Gemini
        api_key = self._get_api_key()
        url = f"https://generativelanguage.googleapis.com/v1beta/{self.model}:generateContent?key={api_key}"
        
        payload = {
            "contents": [
                {
                    "parts": [{"text": prompt}]
                }
            ],
            "generationConfig": {
                "responseMimeType": "application/json",
                "responseSchema": TUTOR_RESPONSE_SCHEMA
            }
        }

        start_gemini = time.perf_counter()
        response = await self.client.post(url, json=payload)
        gemini_latency = time.perf_counter() - start_gemini

        if response.status_code != 200:
            logger.error(f"Gemini AI Tutor API error: {response.status_code} - {response.text}")
            if response.status_code == 429 or "RESOURCE_EXHAUSTED" in response.text:
                raise HTTPException(
                    status_code=503,
                    detail="Gemini quota exhausted"
                )
            response.raise_for_status()

        response_data = response.json()
        logger.info(f"Gemini AI Tutor completed in {gemini_latency:.4f}s")

        try:
            raw_text = response_data["candidates"][0]["content"]["parts"][0]["text"]
            structured_res = json.loads(raw_text)
        except Exception as e:
            logger.exception("Failed to parse AI Tutor structured JSON from Gemini response")
            raise ValueError(f"Invalid structured AI response: {str(e)}")

        # 7. Update conversation memory (only text answer is stored)
        self.memory[document_id].append({"role": "user", "text": message})
        self.memory[document_id].append({"role": "model", "text": structured_res["answer"]})

        # Return full payload
        return {
            "answer": structured_res["answer"],
            "sources": sources,
            "page_numbers": structured_res["page_numbers"],
            "related_concepts": structured_res["related_concepts"],
            "confidence_score": structured_res["confidence_score"],
            "follow_up_questions": structured_res["follow_up_questions"]
        }

    async def close(self):
        await self.client.aclose()
