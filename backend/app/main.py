import time
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger

from app.core.config import settings
from app.core.constants import VERSION, DESCRIPTION
from app.core.logging import setup_logging
from app.api.v1.routes.upload import router as upload_router
from app.api.v1.routes.knowledge import router as knowledge_router
from app.api.v1.routes.chat import router as chat_router

# Keep track of server start time globally
START_TIME = time.time()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # App startup event actions
    setup_logging()
    global START_TIME
    START_TIME = time.time()
    logger.info(f"Starting {settings.APP_NAME} in environment: {settings.APP_ENV}...")
    logger.info("EduSphere storage folders mapped and configured.")
    
    yield
    
    # App shutdown event actions
    logger.info(f"Shutting down {settings.APP_NAME}...")

app = FastAPI(
    title=settings.APP_NAME,
    description=DESCRIPTION,
    version=VERSION,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configure CORS origins middlewares
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ingest and route configurations
app.include_router(upload_router, prefix="/api/v1", tags=["Ingestion"])
app.include_router(knowledge_router, prefix="/api/v1", tags=["Knowledge Engine"])
app.include_router(chat_router, prefix="/api/v1", tags=["AI Tutor"])

@app.get("/", tags=["General"])
async def root():
    """
    Root entry portal verification endpoint.
    """
    return {
        "message": "EduSphere AI Backend Running",
        "app": settings.APP_NAME,
        "version": VERSION,
        "environment": settings.APP_ENV
    }

@app.get("/health", tags=["Monitoring"])
async def health():
    """
    Uptime and health verification checks.
    """
    uptime_seconds = time.time() - START_TIME
    return {
        "status": "healthy",
        "version": VERSION,
        "uptime": f"{uptime_seconds:.2f}s",
        "environment": settings.APP_ENV
    }
