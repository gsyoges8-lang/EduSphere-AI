// =============================================================================
// EduSphere AI — TypeScript Types
// Mirrors backend Pydantic schemas for type-safe frontend integration.
// =============================================================================

// --- Upload API ---

export interface UploadResponse {
  success: boolean;
  document_id: string;
  filename: string;
  pages: number;
  processing_time: number;
  status: string;
}

// --- Indexing API ---

export interface IndexResponse {
  success: boolean;
  document_id: string;
  chunks_count: number;
  indexing_time: number;
}

// --- Study Workspace API ---

export interface Definition {
  term: string;
  definition: string;
}

export interface StudyWorkspaceResponse {
  document_id: string;
  executive_summary: string;
  key_concepts: string[];
  important_definitions: Definition[];
  learning_objectives: string[];
  important_topics: string[];
  potential_exam_questions: string[];
  revision_notes: string;
  estimated_difficulty: string;
  estimated_study_time: string;
  generated_at: string;
  total_chunks_processed: number;
  total_words_processed: number;
}

// --- Search API ---

export interface SearchRequest {
  query: string;
  document_ids?: string[];
  n_results?: number;
}

export interface SearchResultResponse {
  document_id: string;
  chunk_id: string;
  page_number: number;
  similarity_score: number;
  chunk_text: string;
}

// --- Processing Pipeline ---

export type ProcessingStage =
  | 'idle'
  | 'uploading'
  | 'extracting'
  | 'indexing'
  | 'generating'
  | 'complete'
  | 'error';

export interface ProcessingStep {
  key: ProcessingStage;
  label: string;
  emoji: string;
}

export const PROCESSING_STEPS: ProcessingStep[] = [
  { key: 'uploading', label: 'Uploading PDF', emoji: '📄' },
  { key: 'extracting', label: 'Extracting Content', emoji: '📚' },
  { key: 'indexing', label: 'Building Knowledge Index', emoji: '🧠' },
  { key: 'generating', label: 'Generating AI Study Workspace', emoji: '✨' },
  { key: 'complete', label: 'Ready to Learn', emoji: '✅' },
];

// --- Uploaded Document (frontend state tracking) ---

export interface UploadedDocument {
  document_id: string;
  filename: string;
  pages: number;
  chunks: number;
  processing_time: number;
  indexing_time: number;
  status: 'processing' | 'indexed' | 'error';
  uploaded_at: string;
  category: 'Book' | 'Note' | 'Assignment' | 'Previous Paper';
}

// --- API Error ---

export interface ApiError {
  message: string;
  status?: number;
  detail?: string;
}

// --- Chat/Tutor API ---

export interface ChatSource {
  chunk_id: string;
  page_number: number;
  chunk_text: string;
}

export interface ChatResponse {
  answer: string;
  sources: ChatSource[];
  page_numbers: number[];
  related_concepts: string[];
  confidence_score: number;
  follow_up_questions: string[];
}

