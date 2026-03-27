"""LLM module for AI-powered evidence search."""

from app.llm.base import BaseLLM, LLMResponse
from app.llm.factory import get_llm

__all__ = ["BaseLLM", "LLMResponse", "get_llm"]
