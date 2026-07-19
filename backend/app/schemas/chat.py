from pydantic import BaseModel, Field
from typing import List, Optional

class ChatRequest(BaseModel):
    message: str = Field(..., description="The user's query or question")
    document_id: str = Field(..., description="The ID of the document currently active")

class ChatSource(BaseModel):
    chunk_id: str = Field(..., description="Chunk ID citation")
    page_number: int = Field(..., description="Page number of the citation")
    chunk_text: str = Field(..., description="Matching text segment snippet")

class ChatResponse(BaseModel):
    answer: str = Field(..., description="The grounded tutor response")
    sources: List[ChatSource] = Field(..., description="Relevant text sources and snippets used")
    page_numbers: List[int] = Field(..., description="Grounded page numbers")
    related_concepts: List[str] = Field(..., description="Related topics or concepts")
    confidence_score: float = Field(..., description="Confidence estimate of answer relevance")
    follow_up_questions: List[str] = Field(..., description="Grounded follow-up questions")
