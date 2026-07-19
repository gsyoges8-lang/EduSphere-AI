import time
import json
from typing import List
from fastapi import APIRouter, HTTPException, Depends
from loguru import logger

from app.schemas.knowledge import IndexResponse, SearchRequest, SearchResultResponse, StudyWorkspaceResponse
from app.services.chunking_service import ChunkingService
from app.services.embedding_service import GeminiEmbeddingService, BaseEmbeddingService
from app.services.vector_service import VectorService
from app.services.search_service import SearchService
from app.services.study_workspace_service import StudyWorkspaceService

router = APIRouter()

# Singletons for services
_embedding_service = None
_vector_service = None
_search_service = None
_workspace_service = None

def get_workspace_service() -> StudyWorkspaceService:
    global _workspace_service
    if _workspace_service is None:
        _workspace_service = StudyWorkspaceService()
    return _workspace_service

def get_embedding_service() -> BaseEmbeddingService:
    global _embedding_service
    if _embedding_service is None:
        _embedding_service = GeminiEmbeddingService()
    return _embedding_service

def get_vector_service() -> VectorService:
    global _vector_service
    if _vector_service is None:
        _vector_service = VectorService()
    return _vector_service

def get_search_service() -> SearchService:
    global _search_service
    if _search_service is None:
        _search_service = SearchService(get_embedding_service(), get_vector_service())
    return _search_service

@router.post(
    "/index/{document_id}",
    response_model=IndexResponse,
    status_code=200,
    summary="Index a processed document into persistent vector space",
    description="Processes document chunks, generates embeddings using Gemini, and indexes into ChromaDB."
)
async def index_document(document_id: str, force_regenerate: bool = False):
    """
    Takes processed document JSON, creates sentence-aware chunks, 
    generates embeddings via Google Gemini Embedding API, upserts them into ChromaDB,
    and automatically generates a complete AI Study Workspace immediately after indexing is complete.
    """
    logger.info(f"API Index Request received for document_id: {document_id}, force_regenerate: {force_regenerate}")
    start_time = time.perf_counter()
    
    # 1. Chunk document
    try:
        chunks = ChunkingService.chunk_document(document_id)
    except FileNotFoundError as e:
        logger.warning(f"Document chunking failed: File not found for document_id {document_id}")
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.exception(f"Chunking failed for document_id {document_id}")
        raise HTTPException(status_code=500, detail=f"Chunking failed: {str(e)}")

    if not chunks:
        latency = time.perf_counter() - start_time
        return {
            "success": True,
            "document_id": document_id,
            "chunks_count": 0,
            "indexing_time": round(latency, 4)
        }

    # 2. Generate embeddings
    try:
        chunk_texts = [c["chunk_text"] for c in chunks]
        embedding_service = get_embedding_service()
        embeddings = await embedding_service.get_embeddings(chunk_texts, task_type="RETRIEVAL_DOCUMENT")
    except Exception as e:
        logger.exception(f"Embedding generation failed for document_id {document_id}")
        raise HTTPException(status_code=500, detail=f"Embedding generation failed: {str(e)}")

    # 3. Index/Upsert in ChromaDB
    try:
        # Load processed document info for additional metadata
        import os
        import json
        from app.core.constants import PROCESSED_DIR
        
        json_path = os.path.join(PROCESSED_DIR, f"{document_id}.json")
        with open(json_path, "r", encoding="utf-8") as f:
            doc_data = json.load(f)
            
        doc_metadata = {
            "filename": doc_data.get("filename"),
            "total_pages": doc_data.get("metadata", {}).get("total_pages"),
            "processed_at": doc_data.get("processed_at")
        }
        
        vector_service = get_vector_service()
        vector_service.upsert_chunks(
            document_id=document_id,
            chunks=chunks,
            embeddings=embeddings,
            doc_metadata=doc_metadata
        )
    except Exception as e:
        logger.exception(f"Vector database index ingestion failed for document_id {document_id}")
        raise HTTPException(status_code=500, detail=f"Vector storage ingestion failed: {str(e)}")

    # 4. Generate AI Study Workspace immediately after indexing is complete
    try:
        workspace_service = get_workspace_service()
        await workspace_service.generate_workspace(document_id, force=force_regenerate)
    except HTTPException as he:
        raise he
    except Exception as e:
        logger.exception(f"Workspace generation failed for document_id {document_id}")
        raise HTTPException(status_code=500, detail=f"Workspace generation failed: {str(e)}")

    latency = time.perf_counter() - start_time
    logger.info(f"API Index Request and Workspace Generation finished successfully for document_id {document_id} in {latency:.4f}s")
    
    return {
        "success": True,
        "document_id": document_id,
        "chunks_count": len(chunks),
        "indexing_time": round(latency, 4)
    }

@router.post(
    "/search",
    response_model=List[SearchResultResponse],
    status_code=200,
    summary="Perform semantic vector search queries",
    description="Queries indexed materials via vector similarity search using Gemini query embeddings."
)
async def semantic_search(request: SearchRequest):
    """
    Performs vector search retrieval matching of query against vector space collections.
    """
    logger.info(f"API Search Request received. Query: '{request.query}'")
    search_service = get_search_service()
    
    try:
        results = await search_service.search(
            query=request.query,
            document_ids=request.document_ids,
            n_results=request.n_results
        )
        return results
    except Exception as e:
        logger.exception("Semantic search endpoint failed")
        raise HTTPException(status_code=500, detail=f"Search failed: {str(e)}")

@router.get(
    "/workspace/{document_id}",
    response_model=StudyWorkspaceResponse,
    status_code=200,
    summary="Retrieve generated study workspace details",
    description="Retrieves the cached AI study workspace details including summary, topics, revision notes, definitions, etc."
)
async def get_study_workspace(document_id: str):
    """
    Loads and returns the study workspace details from local storage cache.
    """
    logger.info(f"API Get Study Workspace Request received for document_id: {document_id}")
    import os
    from app.services.study_workspace_service import WORKSPACES_DIR
    
    workspace_path = os.path.join(WORKSPACES_DIR, f"{document_id}.json")
    if not os.path.exists(workspace_path):
        logger.warning(f"Workspace cache file not found: {workspace_path}")
        raise HTTPException(status_code=404, detail="Study workspace not found. Ensure the document is indexed.")
        
    try:
        with open(workspace_path, "r", encoding="utf-8") as f:
            workspace_data = json.load(f)
        return workspace_data
    except Exception as e:
        logger.exception(f"Failed to load study workspace for document_id {document_id}")
        raise HTTPException(status_code=500, detail=f"Failed to read workspace cache: {str(e)}")

