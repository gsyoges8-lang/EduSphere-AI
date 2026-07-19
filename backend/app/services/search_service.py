import time
from typing import List, Dict, Any, Optional
from loguru import logger

from app.services.embedding_service import BaseEmbeddingService
from app.services.vector_service import VectorService

class SearchService:
    def __init__(self, embedding_service: BaseEmbeddingService, vector_service: VectorService):
        self.embedding_service = embedding_service
        self.vector_service = vector_service

    async def search(
        self,
        query: str,
        document_ids: Optional[List[str]] = None,
        n_results: int = 5
    ) -> List[Dict[str, Any]]:
        """
        Generate query embedding and retrieve Top N matches from VectorService.
        Logs latency.
        """
        logger.info(f"Search request received. Query: '{query}', Filter Document IDs: {document_ids}")
        
        start_time = time.perf_counter()
        
        # 1. Generate query embedding (using RETRIEVAL_QUERY for optimized query similarity matching)
        query_embedding = await self.embedding_service.get_embedding(query, task_type="RETRIEVAL_QUERY")
        
        # 2. Retrieve matched document chunks
        results = self.vector_service.query(
            query_embedding=query_embedding,
            n_results=n_results,
            document_ids=document_ids
        )
        
        latency = time.perf_counter() - start_time
        logger.info(f"Search query finished. Results: {len(results)}, Latency: {latency:.4f}s")
        
        return results
