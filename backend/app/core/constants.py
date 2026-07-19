import os

VERSION = "0.1.0"
DESCRIPTION = "EduSphere AI Backend: Transform textbooks into intelligent learning companions."

# Base paths calculation
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
STORAGE_DIR = os.path.join(BASE_DIR, "storage")

UPLOADS_DIR = os.path.join(STORAGE_DIR, "uploads")
PROCESSED_DIR = os.path.join(STORAGE_DIR, "processed")
CHUNKS_DIR = os.path.join(STORAGE_DIR, "chunks")
VECTORS_DIR = os.path.join(STORAGE_DIR, "vectors")
CACHE_DIR = os.path.join(STORAGE_DIR, "cache")

# Upload and Validation specifications
MAX_UPLOAD_SIZE = 10 * 1024 * 1024  # 10MB Limit
ALLOWED_EXTENSIONS = {".pdf"}
ALLOWED_MIME_TYPES = {"application/pdf"}
