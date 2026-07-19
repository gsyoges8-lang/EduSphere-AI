import os
import chromadb
from typing import List, Dict, Any
from loguru import logger
from app.core.constants import VECTORS_DIR

class VectorService:
    def __init__(self):
        # Persistent storage for ChromaDB
        os.makedirs(VECTORS_DIR, exist_ok=True)
        self.client = chromadb.PersistentClient(path=VECTORS_DIR)
        # Use cosine distance for similarity matching
        self.collection = self.client.get_or_create_collection(
            name="documents",
            metadata={"hnsw:space": "cosine"}
        )

    def upsert_chunks(
        self,
        document_id: str,
        chunks: List[Dict[str, Any]],
        embeddings: List[List[float]],
        doc_metadata: Dict[str, Any]
    ) -> None:
        """
        Delete old chunks for the document_id, then upsert new chunks and their embeddings into ChromaDB.
        """
        logger.info(f"VectorService indexing request for {len(chunks)} chunks under document: {document_id}")
        
        # 1. Prevent duplicate indexing by deleting existing entries under this document_id
        try:
            self.collection.delete(where={"document_id": document_id})
            logger.debug(f"Cleared existing ChromaDB indices for document_id: {document_id}")
        except Exception as e:
            logger.warning(f"ChromaDB clear before index failed for document_id {document_id}: {str(e)}")

        if not chunks:
            logger.warning("No chunks provided to index.")
            return

        # 2. Extract values for upserting
        ids = []
        documents = []
        metadatas = []
        
        for idx, chunk in enumerate(chunks):
            chunk_id = chunk["chunk_id"]
            chunk_text = chunk["chunk_text"]
            page_number = chunk["page_number"]
            word_count = chunk["word_count"]
            character_count = chunk["character_count"]
            
            # Construct metadata (ChromaDB allows only string, int, float, bool)
            meta = {
                "document_id": document_id,
                "chunk_id": chunk_id,
                "page_number": int(page_number),
                "word_count": int(word_count),
                "character_count": int(character_count),
                "filename": str(doc_metadata.get("filename") or ""),
                "total_pages": int(doc_metadata.get("total_pages") or 0),
                "processed_at": str(doc_metadata.get("processed_at") or "")
            }
            
            ids.append(chunk_id)
            documents.append(chunk_text)
            metadatas.append(meta)

        # 3. Perform upsert
        self.collection.upsert(
            ids=ids,
            embeddings=embeddings,
            metadatas=metadatas,
            documents=documents
        )
        logger.info(f"Successfully indexed/upserted {len(chunks)} chunks in ChromaDB for document: {document_id}")

    def query(self, query_embedding: List[float], n_results: int = 5, document_ids: List[str] = None) -> List[Dict[str, Any]]:
        """
        Query ChromaDB for similar chunks.
        Allows filtering by specific document IDs.
        """
        # Construct filter dict if document_ids are provided
        where_filter = None
        if document_ids:
            if len(document_ids) == 1:
                where_filter = {"document_id": document_ids[0]}
            elif len(document_ids) > 1:
                where_filter = {"document_id": {"$in": document_ids}}
                
        results = self.collection.query(
            query_embeddings=[query_embedding],
            n_results=n_results,
            where=where_filter
        )
        
        formatted_results = []
        if not results or not results.get("ids") or len(results["ids"][0]) == 0:
            return formatted_results

        ids = results["ids"][0]
        distances = results["distances"][0]
        metadatas = results["metadatas"][0]
        documents = results["documents"][0]

        for i in range(len(ids)):
            # Convert cosine distance to similarity score
            # cosine distance = 1 - cosine similarity
            # So cosine similarity = 1 - cosine distance
            dist = distances[i]
            similarity_score = round(max(0.0, 1.0 - dist), 4)
            
            meta = metadatas[i] or {}
            
            formatted_results.append({
                "document_id": meta.get("document_id"),
                "chunk_id": ids[i],
                "page_number": meta.get("page_number"),
                "similarity_score": similarity_score,
                "chunk_text": documents[i]
            })

        return formatted_results
