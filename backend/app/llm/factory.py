"""LLM factory for creating LLM instances."""

import logging
from typing import Optional

from app.llm.base import BaseLLM
from app.llm.claude import ClaudeLLM, get_claude_llm

logger = logging.getLogger(__name__)


class LLMFactory:
    """Factory for creating LLM instances."""

    _instances: dict = {}

    @classmethod
    def get_llm(cls, provider: str = "claude", **kwargs) -> BaseLLM:
        """Get an LLM instance.

        Args:
            provider: LLM provider name (currently only "claude" is supported)
            **kwargs: Additional arguments for the LLM constructor

        Returns:
            BaseLLM instance
        """
        cache_key = f"{provider}:{str(kwargs)}"

        if cache_key not in cls._instances:
            if provider == "claude":
                preset = kwargs.get("preset", "default")
                cls._instances[cache_key] = get_claude_llm(preset=preset)
            else:
                raise ValueError(f"Unsupported LLM provider: {provider}")

            logger.info(f"Created LLM instance: {provider} ({cache_key})")

        return cls._instances[cache_key]

    @classmethod
    def clear_cache(cls) -> None:
        """Clear the instance cache."""
        cls._instances.clear()


# Convenience function
def get_llm(provider: str = "claude", **kwargs) -> BaseLLM:
    """Get an LLM instance.

    Args:
        provider: LLM provider name
        **kwargs: Additional arguments

    Returns:
        BaseLLM instance
    """
    return LLMFactory.get_llm(provider, **kwargs)
