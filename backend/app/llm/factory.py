"""LLM factory for creating LLM instances."""

import logging
from typing import Optional

from app.config import get_settings
from app.llm.base import BaseLLM
from app.llm.claude import ClaudeLLM, get_claude_llm
from app.llm.openai import OpenAILLM, get_openai_llm

logger = logging.getLogger(__name__)
settings = get_settings()


class LLMFactory:
    """Factory for creating LLM instances."""

    _instances: dict = {}

    @classmethod
    def get_llm(cls, provider: Optional[str] = None, **kwargs) -> BaseLLM:
        """Get an LLM instance.

        Args:
            provider: LLM provider name ("openai" or "claude").
                      If None, uses LLM_PROVIDER from settings.
            **kwargs: Additional arguments for the LLM constructor

        Returns:
            BaseLLM instance
        """
        # Use configured provider if not specified
        if provider is None:
            provider = settings.llm_provider

        cache_key = f"{provider}:{str(kwargs)}"

        if cache_key not in cls._instances:
            if provider == "claude":
                preset = kwargs.get("preset", "default")
                cls._instances[cache_key] = get_claude_llm(preset=preset)
            elif provider == "openai":
                preset = kwargs.get("preset", "default")
                cls._instances[cache_key] = get_openai_llm(preset=preset)
            else:
                raise ValueError(f"Unsupported LLM provider: {provider}")

            logger.info(f"Created LLM instance: {provider} ({cache_key})")

        return cls._instances[cache_key]

    @classmethod
    def clear_cache(cls) -> None:
        """Clear the instance cache."""
        cls._instances.clear()


# Convenience function
def get_llm(provider: Optional[str] = None, **kwargs) -> BaseLLM:
    """Get an LLM instance.

    Args:
        provider: LLM provider name (defaults to LLM_PROVIDER from settings)
        **kwargs: Additional arguments

    Returns:
        BaseLLM instance
    """
    return LLMFactory.get_llm(provider, **kwargs)
