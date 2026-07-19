import os
import time
from abc import ABC, abstractmethod
from typing import List, Optional
import httpx
from loguru import logger

from app.core.config import settings

class BaseEmbeddingService(ABC):
    @abstractmethod
    async def get_embedding(self, text: str, task_type: str = "RETRIEVAL_DOCUMENT") -> List[float]:
        """
        Generate embedding for a single text string.
        """
        pass

    @abstractmethod
    async def get_embeddings(self, texts: List[str], task_type: str = "RETRIEVAL_DOCUMENT") -> List[List[float]]:
        """
        Generate embeddings for a list of text strings in batch.
        """
        pass


class GeminiEmbeddingService(BaseEmbeddingService):
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY")
        self.model = "models/gemini-embedding-001"
        self.client = httpx.AsyncClient(timeout=60.0)

    def _get_api_key(self) -> str:
        if not self.api_key:
            logger.error("GEMINI_API_KEY is not set.")
            raise ValueError("GEMINI_API_KEY must be provided in config settings or environment variables.")
        return self.api_key

    async def get_embedding(self, text: str, task_type: str = "RETRIEVAL_DOCUMENT") -> List[float]:
        api_key = self._get_api_key()
        url = f"https://generativelanguage.googleapis.com/v1beta/{self.model}:embedContent?key={api_key}"
        
        payload = {
            "model": self.model,
            "content": {
                "parts": [{"text": text}]
            },
            "taskType": task_type
        }
        
        start_time = time.perf_counter()
        response = await self.client.post(url, json=payload)
        latency = time.perf_counter() - start_time
        
        if response.status_code != 200:
            logger.error(f"Gemini Embedding API error: {response.status_code} - {response.text}")
            response.raise_for_status()
            
        data = response.json()
        embedding = data.get("embedding", {}).get("values", [])
        
        logger.info(f"Generated single embedding in {latency:.4f}s. Dim: {len(embedding)}")
        return embedding

    async def get_embeddings(self, texts: List[str], task_type: str = "RETRIEVAL_DOCUMENT") -> List[List[float]]:
        if not texts:
            return []
            
        api_key = self._get_api_key()
        url = f"https://generativelanguage.googleapis.com/v1beta/{self.model}:batchEmbedContents?key={api_key}"
        
        # Batch requests in sizes of 100 to respect API limits
        batch_size = 100
        all_embeddings = []
        
        start_time = time.perf_counter()
        
        for idx in range(0, len(texts), batch_size):
            chunk_texts = texts[idx:idx + batch_size]
            requests = [
                {
                    "model": self.model,
                    "content": {
                        "parts": [{"text": t}]
                    },
                    "taskType": task_type
                }
                for t in chunk_texts
            ]
            
            payload = {"requests": requests}
            
            logger.debug(f"Sending batch embedding request for {len(chunk_texts)} texts...")
            response = await self.client.post(url, json=payload)
            
            if response.status_code != 200:
                logger.error(f"Gemini Batch Embedding API error: {response.status_code} - {response.text}")
                response.raise_for_status()
                
            data = response.json()
            embeddings_list = data.get("embeddings", [])
            for emb in embeddings_list:
                all_embeddings.append(emb.get("values", []))
                
        latency = time.perf_counter() - start_time
        logger.info(f"Generated {len(texts)} embeddings in {latency:.4f}s.")
        return all_embeddings

    async def close(self):
        await self.client.aclose()


class FutureEmbeddingService(BaseEmbeddingService):
    """
    Placeholder service for switching embedding providers in the future.
    """
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key

    async def get_embedding(self, text: str, task_type: str = "RETRIEVAL_DOCUMENT") -> List[float]:
        # Return a mock zero-vector of typical dimension (e.g. 768)
        logger.warning("FutureEmbeddingService.get_embedding called (Placeholder). Returning dummy embedding.")
        return [0.0] * 768

    async def get_embeddings(self, texts: List[str], task_type: str = "RETRIEVAL_DOCUMENT") -> List[List[float]]:
        logger.warning(f"FutureEmbeddingService.get_embeddings called with {len(texts)} texts (Placeholder). Returning dummy embeddings.")
        return [[0.0] * 768 for _ in texts]
