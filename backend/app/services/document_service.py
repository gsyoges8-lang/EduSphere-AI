import os
import uuid
import time
import json
import fitz  # PyMuPDF
from datetime import datetime, timezone
from fastapi import UploadFile, HTTPException
from loguru import logger

from app.core.constants import (
    UPLOADS_DIR,
    PROCESSED_DIR,
    MAX_UPLOAD_SIZE,
    ALLOWED_EXTENSIONS,
    ALLOWED_MIME_TYPES
)
from app.utils.text_cleaner import clean_text

class DocumentService:
    @staticmethod
    def validate_file(file: UploadFile, size: int) -> None:
        """
        Validates file bounds: size constraints, extension matches, and MIME-type signatures.
        """
        # Validate file size
        if size > MAX_UPLOAD_SIZE:
            logger.warning(f"File upload rejected: size {size} bytes exceeds limit.")
            raise HTTPException(
                status_code=413,
                detail="Request entity too large. File size exceeds the 10MB limit."
            )
        
        # Validate file extension
        _, ext = os.path.splitext(file.filename or "")
        if ext.lower() not in ALLOWED_EXTENSIONS:
            logger.warning(f"File upload rejected: extension {ext} not allowed.")
            raise HTTPException(
                status_code=415,
                detail="Unsupported media type. Only PDF files are allowed."
            )

        # Validate MIME type
        if file.content_type not in ALLOWED_MIME_TYPES:
            logger.warning(f"File upload rejected: MIME-type {file.content_type} not allowed.")
            raise HTTPException(
                status_code=415,
                detail="Unsupported media type. Content-Type must be application/pdf."
            )

    @classmethod
    def process_document(cls, file: UploadFile, file_bytes: bytes) -> dict:
        """
        Ingest, parse, clean, and store PDF contents.
        Returns metadata properties for routing responses.
        """
        start_time = time.perf_counter()
        filename = file.filename or "unknown.pdf"
        size = len(file_bytes)
        
        # 1. Validation
        cls.validate_file(file, size)
        
        # 2. Assign unique document ID and prepare save paths
        document_id = str(uuid.uuid4())
        logger.info(f"Uploading file '{filename}' ({size} bytes). Assigned ID: {document_id}")
        
        os.makedirs(UPLOADS_DIR, exist_ok=True)
        os.makedirs(PROCESSED_DIR, exist_ok=True)
        
        pdf_path = os.path.join(UPLOADS_DIR, f"{document_id}.pdf")
        json_path = os.path.join(PROCESSED_DIR, f"{document_id}.json")
        
        # 3. Save original PDF using document_id (Never original filename)
        with open(pdf_path, "wb") as f:
            f.write(file_bytes)
        logger.debug(f"Saved raw PDF: {pdf_path}")

        # 4. Open and Parse PDF
        try:
            doc = fitz.open(stream=file_bytes, filetype="pdf")
        except Exception as e:
            logger.error(f"Failed to open PDF stream for ID {document_id}: {str(e)}")
            if os.path.exists(pdf_path):
                os.remove(pdf_path)
            raise HTTPException(
                status_code=422,
                detail="Invalid or corrupted PDF file structure."
            )
            
        try:
            # Check for encryption
            if doc.is_encrypted:
                logger.warning(f"Document {document_id} is encrypted.")
                raise HTTPException(
                    status_code=422,
                    detail="Encrypted PDFs are not supported."
                )

            # Check for page count
            if doc.page_count == 0:
                logger.warning(f"Document {document_id} has zero pages.")
                raise HTTPException(
                    status_code=422,
                    detail="Invalid or corrupted PDF file: Contains 0 pages."
                )

            # 5. Extract metadata
            meta = doc.metadata or {}
            
            # 6. Extract page by page text and clean it
            pages_list = []
            total_words = 0
            
            for i in range(doc.page_count):
                page = doc.load_page(i)
                raw_text = page.get_text() or ""
                clean_txt = clean_text(raw_text)
                
                # If page is empty after text cleaning, skip it
                if not clean_txt:
                    logger.debug(f"Skipping empty page {i+1} for ID {document_id}")
                    continue
                    
                char_count = len(clean_txt)
                words_list = clean_txt.split()
                words_count = len(words_list)
                total_words += words_count
                
                pages_list.append({
                    "page": i + 1,
                    "text": clean_txt,
                    "characters": char_count,
                    "words": words_count,
                    "text_length": char_count  # Character length for future chunk splitting calculations
                })
                
            # If all pages are empty, raise validation error
            if not pages_list:
                logger.warning(f"Document {document_id} extracted text is empty.")
                raise HTTPException(
                    status_code=422,
                    detail="Extracted PDF text is empty."
                )

            # Calculate reading time
            estimated_reading_time = total_words / 200.0

            # Package metadata details
            extracted_metadata = {
                "title": meta.get("title") or filename,
                "author": meta.get("author"),
                "creator": meta.get("creator"),
                "producer": meta.get("producer"),
                "subject": meta.get("subject"),
                "keywords": meta.get("keywords"),
                "creation_date": meta.get("creationDate"),
                "total_pages": doc.page_count,
                "estimated_reading_time_minutes": round(estimated_reading_time, 2)
            }

            processing_time = time.perf_counter() - start_time

            # 7. Construct final JSON database format
            processed_json = {
                "document_id": document_id,
                "filename": filename,
                "metadata": extracted_metadata,
                "pages": pages_list,
                "processed_at": datetime.now(timezone.utc).isoformat(),
                "processing_version": "1.0.0",
                "processing_time": round(processing_time, 4)
            }

            # Write JSON file to storage/processed/
            with open(json_path, "w", encoding="utf-8") as jf:
                json.dump(processed_json, jf, ensure_ascii=False, indent=2)
                
            logger.info(f"Processed document {document_id} successfully. Pages: {len(pages_list)}, Time: {processing_time:.4f}s")
            
            return {
                "success": True,
                "document_id": document_id,
                "filename": filename,
                "pages": len(pages_list),
                "processing_time": round(processing_time, 4),
                "status": "processed"
            }

        finally:
            doc.close()
