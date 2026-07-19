from fastapi import APIRouter, HTTPException, Depends
from loguru import logger

from app.schemas.chat import ChatRequest, ChatResponse
from app.services.tutor_service import TutorService
from app.api.v1.routes.knowledge import (
    get_embedding_service,
    get_vector_service,
    get_workspace_service
)

router = APIRouter()

# Singleton for TutorService
_tutor_service = None

def get_tutor_service() -> TutorService:
    global _tutor_service
    if _tutor_service is None:
        _tutor_service = TutorService(
            embedding_service=get_embedding_service(),
            vector_service=get_vector_service(),
            workspace_service=get_workspace_service()
        )
    return _tutor_service

@router.post(
    "/chat",
    response_model=ChatResponse,
    status_code=200,
    summary="Interact with the grounded AI Tutor",
    description="Sends student questions through RAG vector searches, conversation memory, and answers them."
)
async def tutor_chat(
    request: ChatRequest,
    tutor_service: TutorService = Depends(get_tutor_service)
):
    """
    Submits user queries to RAG pipeline. Returns grounded answer, sources, cited pages, related concepts,
    confidence score, and three follow-up questions.
    """
    logger.info(f"API Chat request received for document_id: {request.document_id}")
    try:
        response = await tutor_service.chat(
            message=request.message,
            document_id=request.document_id
        )
        return response
    except HTTPException as he:
        raise he
    except Exception as e:
        logger.exception("AI Tutor endpoint chat request failed")
        raise HTTPException(status_code=500, detail=f"AI Tutor session failure: {str(e)}")

@router.post(
    "/chat/clear/{document_id}",
    status_code=200,
    summary="Clear conversation memory for a document"
)
async def clear_chat_memory(
    document_id: str,
    tutor_service: TutorService = Depends(get_tutor_service)
):
    """
    Resets conversation memory state for the active document.
    """
    tutor_service.clear_memory(document_id)
    return {"message": f"Memory cleared for document {document_id}"}
