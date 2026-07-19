from typing import List, Optional
from pydantic import BaseModel, Field

class IndexResponse(BaseModel):
    success: bool = Field(..., description="True if indexing finished successfully")
    document_id: str = Field(..., description="Unique ID of the indexed document")
    chunks_count: int = Field(..., description="Number of text chunks created and indexed")
    indexing_time: float = Field(..., description="Time taken to process and index in seconds")

class SearchRequest(BaseModel):
    query: str = Field(..., description="Semantic search query string")
    document_ids: Optional[List[str]] = Field(None, description="Optional document IDs to filter by")
    n_results: Optional[int] = Field(5, description="Number of top matches to retrieve")

class SearchResultResponse(BaseModel):
    document_id: str = Field(..., description="Source document ID")
    chunk_id: str = Field(..., description="Unique chunk ID identifier")
    page_number: int = Field(..., description="1-indexed source page number")
    similarity_score: float = Field(..., description="Cosine similarity score (0.0 to 1.0)")
    chunk_text: str = Field(..., description="Extracted chunk text content")

class Definition(BaseModel):
    term: str
    definition: str

class StudyWorkspaceResponse(BaseModel):
    document_id: str
    executive_summary: str
    key_concepts: List[str]
    important_definitions: List[Definition]
    learning_objectives: List[str]
    important_topics: List[str]
    potential_exam_questions: List[str]
    revision_notes: str
    estimated_difficulty: str
    estimated_study_time: str
    generated_at: str
    total_chunks_processed: int
    total_words_processed: int

