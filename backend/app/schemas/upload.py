from typing import List, Optional
from pydantic import BaseModel, Field

class PDFMetadata(BaseModel):
    title: Optional[str] = Field(None, description="Metadata title of the PDF")
    author: Optional[str] = Field(None, description="Author identifier")
    creator: Optional[str] = Field(None, description="Creator application metadata")
    producer: Optional[str] = Field(None, description="Producer application tool")
    subject: Optional[str] = Field(None, description="Subject categorization")
    keywords: Optional[str] = Field(None, description="Keywords metadata tag string")
    creation_date: Optional[str] = Field(None, description="Date PDF was drafted")
    total_pages: int = Field(..., description="Count of total pages parsed")
    estimated_reading_time_minutes: float = Field(..., description="Estimated minutes to read (words / 200)")

class ProcessedPage(BaseModel):
    page: int = Field(..., description="1-indexed page index number")
    text: str = Field(..., description="Extracted clean text content of the page")
    characters: int = Field(..., description="Count of total characters in the page text")
    words: int = Field(..., description="Count of total words in the page text")
    text_length: int = Field(..., description="Clean text length calculation (duplicate of characters for chunk offsets)")

class UploadResponse(BaseModel):
    success: bool = Field(..., description="True if PDF processing finished without errors")
    document_id: str = Field(..., description="Generated unique UUID key of the document")
    filename: str = Field(..., description="Original filename of the file")
    pages: int = Field(..., description="Count of processed pages loaded")
    processing_time: float = Field(..., description="Execution latency of processing sequence in seconds")
    status: str = Field("processed", description="Status code check indicator")
