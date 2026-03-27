"""Health check endpoint."""

from fastapi import APIRouter

router = APIRouter(tags=["Health"])


@router.get("/health")
async def health_check() -> dict:
    """Check if the API is running and healthy."""
    return {
        "status": "healthy",
        "service": "Health4Life Impact Calculator API",
        "version": "0.1.0",
    }


@router.get("/")
async def root() -> dict:
    """Root endpoint with API information."""
    return {
        "message": "Welcome to the Health4Life Impact Calculator API",
        "docs": "/docs",
        "health": "/api/v1/health",
    }
