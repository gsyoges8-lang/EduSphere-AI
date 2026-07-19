import os
import json
import time
from typing import List, Dict, Any, Optional
import httpx
from loguru import logger
from fastapi import HTTPException

from app.core.config import settings
from app.core.constants import CHUNKS_DIR

# Define standard storage path for workspaces
WORKSPACES_DIR = os.path.join(os.path.dirname(CHUNKS_DIR), "workspaces")

BATCH_RESPONSE_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "key_concepts": {
            "type": "ARRAY", 
            "items": {"type": "STRING"},
            "description": "List of key concepts in this section"
        },
        "important_definitions": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "term": {"type": "STRING"},
                    "definition": {"type": "STRING"}
                },
                "required": ["term", "definition"]
            },
            "description": "Terms and definitions in this section"
        },
        "learning_objectives": {
            "type": "ARRAY", 
            "items": {"type": "STRING"},
            "description": "Learning objectives covered in this section"
        },
        "important_topics": {
            "type": "ARRAY", 
            "items": {"type": "STRING"},
            "description": "Key topics covered in this section"
        },
        "potential_exam_questions": {
            "type": "ARRAY", 
            "items": {"type": "STRING"},
            "description": "Potential exam questions from this section"
        },
        "revision_notes": {
            "type": "STRING",
            "description": "Detailed revision study notes summarizing this section"
        }
    },
    "required": [
        "key_concepts",
        "important_definitions",
        "learning_objectives",
        "important_topics",
        "potential_exam_questions",
        "revision_notes"
    ]
}

FINAL_RESPONSE_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "executive_summary": {
            "type": "STRING",
            "description": "Comprehensive, high-level executive summary of the entire document"
        },
        "key_concepts": {
            "type": "ARRAY", 
            "items": {"type": "STRING"},
            "description": "Synthesized list of key concepts"
        },
        "important_definitions": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "term": {"type": "STRING"},
                    "definition": {"type": "STRING"}
                },
                "required": ["term", "definition"]
            },
            "description": "Consolidated list of terms and definitions"
        },
        "learning_objectives": {
            "type": "ARRAY", 
            "items": {"type": "STRING"},
            "description": "Consolidated learning objectives"
        },
        "important_topics": {
            "type": "ARRAY", 
            "items": {"type": "STRING"},
            "description": "Consolidated topics covered"
        },
        "potential_exam_questions": {
            "type": "ARRAY", 
            "items": {"type": "STRING"},
            "description": "Consolidated exam questions"
        },
        "revision_notes": {
            "type": "STRING",
            "description": "Unified markdown formatted study notes summarizing everything"
        },
        "estimated_difficulty": {
            "type": "STRING", 
            "enum": ["Easy", "Medium", "Hard"],
            "description": "Difficulty level estimate"
        },
        "estimated_study_time": {
            "type": "STRING",
            "description": "Estimated time needed to study this document (e.g. '3 hours')"
        }
    },
    "required": [
        "executive_summary",
        "key_concepts",
        "important_definitions",
        "learning_objectives",
        "important_topics",
        "potential_exam_questions",
        "revision_notes",
        "estimated_difficulty",
        "estimated_study_time"
    ]
}

class StudyWorkspaceService:
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY")
        self.model = settings.GEMINI_TEXT_MODEL or os.getenv("GEMINI_TEXT_MODEL", "models/gemini-2.5-flash")
        self.client = httpx.AsyncClient(timeout=180.0)
        self.word_threshold = 15000  # Threshold to trigger batch and merge

    def _get_api_key(self) -> str:
        if not self.api_key:
            logger.error("GEMINI_API_KEY is not set.")
            raise ValueError("GEMINI_API_KEY is required for workspace generation.")
        return self.api_key

    async def _call_gemini(self, prompt: str, schema: Dict[str, Any]) -> Dict[str, Any]:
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
                "responseSchema": schema
            }
        }
        
        start = time.perf_counter()
        response = await self.client.post(url, json=payload)
        latency = time.perf_counter() - start
        
        if response.status_code != 200:
            logger.error(f"Gemini API returned error: {response.status_code} - {response.text}")
            if response.status_code == 429 or "RESOURCE_EXHAUSTED" in response.text:
                raise HTTPException(
                    status_code=503,
                    detail="Gemini quota exhausted"
                )
            response.raise_for_status()
            
        data = response.json()
        logger.debug(f"Gemini prompt generation succeeded in {latency:.4f}s")
        
        try:
            text_response = data["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(text_response)
        except Exception as e:
            logger.exception("Failed to parse JSON response from Gemini candidates structure")
            raise ValueError(f"Invalid Gemini response structure: {str(e)}")

    async def generate_workspace(self, document_id: str, force: bool = False) -> Dict[str, Any]:
        """
        Generates study workspace for document_id. Uses local workspace cache if force is False.
        """
        os.makedirs(WORKSPACES_DIR, exist_ok=True)
        workspace_path = os.path.join(WORKSPACES_DIR, f"{document_id}.json")
        
        if os.path.exists(workspace_path) and not force:
            logger.info(f"Retrieving cached study workspace for document: {document_id}")
            with open(workspace_path, "r", encoding="utf-8") as f:
                return json.load(f)

        logger.info(f"Generating new study workspace for document: {document_id}")
        
        # 1. Load chunks from storage
        chunks_path = os.path.join(CHUNKS_DIR, f"{document_id}.json")
        if not os.path.exists(chunks_path):
            logger.error(f"Chunks file not found for indexing workspace: {chunks_path}")
            raise FileNotFoundError(f"Indexed document chunks not found for ID: {document_id}")
            
        with open(chunks_path, "r", encoding="utf-8") as f:
            chunk_data = json.load(f)
            
        chunks = chunk_data.get("chunks", [])
        if not chunks:
            logger.warning(f"Indexed document has zero chunks: {document_id}")
            raise ValueError(f"Document has no text chunks to generate a workspace from.")

        # 2. Measure total words to decide strategy
        total_words = sum(c.get("word_count", 0) for c in chunks)
        logger.info(f"Document total word count: {total_words} words across {len(chunks)} chunks.")
        
        start_time = time.perf_counter()
        
        if total_words < self.word_threshold:
            # Single prompt generation
            logger.info("Processing document workspace in a single execution step...")
            chunks_text = "\n\n".join([f"--- Chunk {c['chunk_index']} (Page {c['page_number']}) ---\n{c['chunk_text']}" for c in chunks])
            
            prompt = (
                "You are an expert study assistant. Below are text chunks extracted from a textbook or document.\n"
                "Analyze them and generate a complete study workspace strictly complying with the requested JSON schema.\n\n"
                f"Document Chunks:\n{chunks_text}"
            )
            
            final_workspace = await self._call_gemini(prompt, FINAL_RESPONSE_SCHEMA)
        else:
            # Map-Reduce: Batch generation and merge
            logger.info(f"Document word count {total_words} exceeds limit {self.word_threshold}. Running Map-Reduce batch merging...")
            
            # Group chunks into batches under word threshold
            batches = []
            current_batch = []
            current_batch_words = 0
            
            for chunk in chunks:
                words = chunk.get("word_count", 0)
                if current_batch_words + words > self.word_threshold and current_batch:
                    batches.append(current_batch)
                    current_batch = [chunk]
                    current_batch_words = words
                else:
                    current_batch.append(chunk)
                    current_batch_words += words
            if current_batch:
                batches.append(current_batch)
                
            logger.info(f"Split document chunks into {len(batches)} batches for mapping...")
            
            partial_workspaces = []
            for idx, batch in enumerate(batches):
                logger.info(f"Processing batch {idx + 1}/{len(batches)} ({len(batch)} chunks)...")
                batch_text = "\n\n".join([f"--- Chunk {c['chunk_index']} (Page {c['page_number']}) ---\n{c['chunk_text']}" for c in batch])
                
                batch_prompt = (
                    "Analyze the following textbook excerpt section and extract key study details.\n"
                    "Provide lists of key concepts, definitions, objectives, topics, potential exam questions, and revision notes.\n"
                    "The output must strictly match the batch study workspace JSON schema.\n\n"
                    f"Excerpt:\n{batch_text}"
                )
                
                partial_ws = await self._call_gemini(batch_prompt, BATCH_RESPONSE_SCHEMA)
                partial_workspaces.append(partial_ws)
                
            # Reduce step: Merge partial workspaces
            logger.info("Merging batch study workspaces into final consolidated workspace...")
            merge_text = json.dumps(partial_workspaces, indent=2)
            
            merge_prompt = (
                "You are an expert study assistant. Below are partial study workspaces generated from different sections of a textbook.\n"
                "Consolidate and merge them into a single, unified, coherent study workspace.\n"
                "Keep the final output highly comprehensive and detailed, and remove any duplicates or redundant items.\n"
                "The output must strictly comply with the final study workspace JSON schema.\n\n"
                f"Partial Workspaces to Merge:\n{merge_text}"
            )
            
            final_workspace = await self._call_gemini(merge_prompt, FINAL_RESPONSE_SCHEMA)

        # 3. Add document ID metadata to workspace structure
        final_workspace["document_id"] = document_id
        final_workspace["generated_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        final_workspace["total_chunks_processed"] = len(chunks)
        final_workspace["total_words_processed"] = total_words

        # 4. Save to workspaces storage
        with open(workspace_path, "w", encoding="utf-8") as f:
            json.dump(final_workspace, f, ensure_ascii=False, indent=2)

        latency = time.perf_counter() - start_time
        logger.info(f"Successfully generated study workspace for document {document_id} in {latency:.4f}s and cached at {workspace_path}")
        
        return final_workspace

    async def close(self):
        await self.client.aclose()
