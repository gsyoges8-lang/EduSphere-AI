from fastapi import APIRouter, UploadFile, File
from app.services.document_service import DocumentService
from app.schemas.upload import UploadResponse

router = APIRouter()

@router.post(
    "/upload",
    response_model=UploadResponse,
    status_code=201,
    summary="Upload and parse study material",
    description="Ingests a PDF textbook, lecture note, or assignment sheet. Validates file rules, parses content page-by-page, sanitizes whitespaces, and caches the clean text into local storage."
)
async def upload_file(file: UploadFile = File(..., description="PDF study guide to process")):
    # Retrieve files byte contents
    file_bytes = await file.read()
    
    # Process document parsing sequence
    result = DocumentService.process_document(file, file_bytes)
    return result
