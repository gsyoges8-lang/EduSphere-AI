import os
import re
import json
from typing import List, Dict, Any
from loguru import logger

from app.core.constants import PROCESSED_DIR, CHUNKS_DIR

class ChunkingService:
    @staticmethod
    def split_into_sentences(text: str) -> List[str]:
        """
        Split a string into sentences using regex boundary detection.
        Avoids splitting on common abbreviations or periods within words.
        """
        # Normalize whitespace
        text = re.sub(r'\s+', ' ', text).strip()
        # Split on sentence ending punctuation followed by space
        # Avoid splitting on common abbreviations like e.g., i.e., Mr., Dr., etc.
        sentence_end = re.compile(r'(?<!\w\.\w.)(?<![A-Z][a-z]\.)(?<=\.|\?|!)\s+')
        sentences = sentence_end.split(text)
        return [s.strip() for s in sentences if s.strip()]

    @classmethod
    def chunk_document(cls, document_id: str) -> List[Dict[str, Any]]:
        """
        Reads processed document JSON, performs sentence-aware chunking,
        and saves chunk JSON file to storage/chunks/{document_id}.json
        """
        logger.info(f"Starting chunking for document: {document_id}")
        
        json_path = os.path.join(PROCESSED_DIR, f"{document_id}.json")
        if not os.path.exists(json_path):
            logger.error(f"Processed document file not found: {json_path}")
            raise FileNotFoundError(f"Processed document JSON not found for ID: {document_id}")

        with open(json_path, "r", encoding="utf-8") as f:
            doc_data = json.load(f)

        pages = doc_data.get("pages", [])
        if not pages:
            logger.warning(f"No pages found in processed document: {document_id}")
            return []

        # Step 1: Split each page's text into sentences and record metadata
        sentences_with_metadata = []
        for page_entry in pages:
            page_num = page_entry.get("page")
            text = page_entry.get("text", "")
            page_sentences = cls.split_into_sentences(text)
            
            for s in page_sentences:
                word_count = len(s.split())
                if word_count > 0:
                    sentences_with_metadata.append({
                        "text": s,
                        "page_number": page_num,
                        "word_count": word_count
                    })

        # Step 2: Build chunks adhering to target word counts (300-500 words) and overlap (50-80 words)
        chunks = []
        current_chunk_sentences = []
        current_words = 0
        i = 0
        total_sentences = len(sentences_with_metadata)

        while i < total_sentences:
            sentence = sentences_with_metadata[i]
            current_chunk_sentences.append(sentence)
            current_words += sentence["word_count"]
            
            # Check if we should close the current chunk
            next_sentence_exceeds = False
            if i + 1 < total_sentences:
                next_sentence_exceeds = (current_words + sentences_with_metadata[i + 1]["word_count"] > 500)
            
            # Close the chunk if:
            # - We have at least 300 words and adding the next sentence exceeds 500 words or we reached target 400 words
            # - Or we have reached the last sentence
            should_close = (current_words >= 300 and (next_sentence_exceeds or current_words >= 400)) or (i == total_sentences - 1)
            
            if should_close:
                chunk_text = " ".join([s["text"] for s in current_chunk_sentences])
                chunk_words = current_words
                chunk_chars = len(chunk_text)
                chunk_page = current_chunk_sentences[0]["page_number"]
                
                chunk_index = len(chunks)
                chunk_id = f"{document_id}_chunk_{chunk_index}"
                
                chunks.append({
                    "document_id": document_id,
                    "chunk_id": chunk_id,
                    "chunk_index": chunk_index,
                    "page_number": chunk_page,
                    "word_count": chunk_words,
                    "character_count": chunk_chars,
                    "chunk_text": chunk_text
                })
                
                # Determine overlap for the next chunk: 50-80 words
                overlap_sentences = []
                overlap_words = 0
                backtrack_index = i
                
                while backtrack_index >= 0:
                    s_back = sentences_with_metadata[backtrack_index]
                    if overlap_words + s_back["word_count"] <= 80:
                        overlap_sentences.insert(0, s_back)
                        overlap_words += s_back["word_count"]
                        backtrack_index -= 1
                    else:
                        # Ensure we have at least one sentence in overlap to avoid infinite loops if a sentence is large
                        if not overlap_sentences:
                            overlap_sentences.insert(0, s_back)
                            overlap_words += s_back["word_count"]
                            backtrack_index -= 1
                        break
                
                # Reset current chunk with the overlap sentences
                current_chunk_sentences = list(overlap_sentences)
                current_words = overlap_words
                i += 1
            else:
                i += 1

        # Step 3: Save chunks JSON file to storage/chunks/{document_id}.json
        os.makedirs(CHUNKS_DIR, exist_ok=True)
        chunks_path = os.path.join(CHUNKS_DIR, f"{document_id}.json")
        
        output_data = {
            "document_id": document_id,
            "filename": doc_data.get("filename"),
            "total_pages": doc_data.get("metadata", {}).get("total_pages"),
            "processed_at": doc_data.get("processed_at"),
            "chunks": chunks
        }
        
        with open(chunks_path, "w", encoding="utf-8") as f:
            json.dump(output_data, f, ensure_ascii=False, indent=2)

        logger.info(f"Completed chunking for document: {document_id}. Generated {len(chunks)} chunks saved to {chunks_path}")
        return chunks
