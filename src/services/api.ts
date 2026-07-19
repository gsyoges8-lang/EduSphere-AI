// =============================================================================
// EduSphere AI — API Service Layer
// Centralized HTTP client for all backend communication.
// =============================================================================

import type {
  UploadResponse,
  IndexResponse,
  StudyWorkspaceResponse,
  SearchResultResponse,
  ChatResponse,
} from '@/types';

// Use relative path so Vite proxy handles routing to backend
const API_BASE =
  import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api/v1`
    : '/api/v1';

// Default timeout (3 minutes — indexing + workspace generation can be slow)
const DEFAULT_TIMEOUT = 180_000;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

class ApiError extends Error {
  status: number;
  detail: string;

  constructor(message: string, status: number, detail: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let detail = 'Unknown error';
    try {
      const body = await response.json();
      detail = body.detail || JSON.stringify(body);
    } catch {
      detail = response.statusText || `HTTP ${response.status}`;
    }

    if (response.status === 404) {
      throw new ApiError('Resource not found', 404, detail);
    }
    if (response.status === 413) {
      throw new ApiError('File too large. Maximum size is 10MB.', 413, detail);
    }
    if (response.status === 422) {
      throw new ApiError('Invalid request. Please check the file format.', 422, detail);
    }
    if (response.status >= 500) {
      throw new ApiError('Server error. Please try again later.', response.status, detail);
    }

    throw new ApiError(`Request failed: ${detail}`, response.status, detail);
  }

  return response.json() as Promise<T>;
}

function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeout: number = DEFAULT_TIMEOUT,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  return fetch(url, { ...options, signal: controller.signal })
    .catch((err) => {
      if (err.name === 'AbortError') {
        throw new ApiError(
          'Request timed out. The server may be processing a large document.',
          0,
          'TIMEOUT',
        );
      }
      // Network error (backend unreachable)
      throw new ApiError(
        'Cannot connect to backend. Please make sure the server is running.',
        0,
        'NETWORK_ERROR',
      );
    })
    .finally(() => clearTimeout(timer));
}

// ---------------------------------------------------------------------------
// API Methods
// ---------------------------------------------------------------------------

/**
 * Upload a PDF document to the backend.
 * POST /api/v1/upload (multipart/form-data)
 */
export async function uploadDocument(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetchWithTimeout(`${API_BASE}/upload`, {
    method: 'POST',
    body: formData,
  });

  return handleResponse<UploadResponse>(response);
}

/**
 * Index a processed document — chunks, embeds, and generates workspace.
 * POST /api/v1/index/{document_id}
 */
export async function indexDocument(documentId: string): Promise<IndexResponse> {
  const response = await fetchWithTimeout(`${API_BASE}/index/${documentId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });

  return handleResponse<IndexResponse>(response);
}

/**
 * Fetch the generated AI study workspace for a document.
 * GET /api/v1/workspace/{document_id}
 */
export async function getWorkspace(documentId: string): Promise<StudyWorkspaceResponse> {
  const response = await fetchWithTimeout(`${API_BASE}/workspace/${documentId}`, {
    method: 'GET',
  });

  return handleResponse<StudyWorkspaceResponse>(response);
}

/**
 * Perform semantic search across indexed documents.
 * POST /api/v1/search
 */
export async function searchDocuments(
  query: string,
  documentIds?: string[],
  nResults: number = 5,
): Promise<SearchResultResponse[]> {
  const response = await fetchWithTimeout(`${API_BASE}/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      document_ids: documentIds || null,
      n_results: nResults,
    }),
  });

  return handleResponse<SearchResultResponse[]>(response);
}

/**
 * Health check — verify backend is reachable.
 * GET /health
 */
export async function checkHealth(): Promise<boolean> {
  try {
    const response = await fetchWithTimeout('/health', { method: 'GET' }, 5_000);
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Send user query to AI Tutor.
 * POST /api/v1/chat
 */
export async function tutorChat(message: string, documentId: string): Promise<ChatResponse> {
  const response = await fetchWithTimeout(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, document_id: documentId }),
  });

  return handleResponse<ChatResponse>(response);
}

/**
 * Clear tutor chat memory.
 * POST /api/v1/chat/clear/{documentId}
 */
export async function clearTutorChat(documentId: string): Promise<{ message: string }> {
  const response = await fetchWithTimeout(`${API_BASE}/chat/clear/${documentId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });

  return handleResponse<{ message: string }>(response);
}

