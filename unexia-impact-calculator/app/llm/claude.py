"""Claude LLM implementation using Anthropic API."""

import logging
from typing import Optional, Any

from anthropic import AsyncAnthropic, APIError as AnthropicAPIError

from app.config import get_settings
from app.llm.base import BaseLLM, LLMResponse, LLMError

settings = get_settings()
logger = logging.getLogger(__name__)


class ClaudeLLM(BaseLLM):
    """Claude LLM implementation using Anthropic API."""

    def __init__(self, model: str = "claude-3-haiku-20240307"):
        """Initialize Claude LLM.

        Args:
            model: The Claude model to use. Defaults to Haiku for speed/cost.
                   Options: claude-3-haiku-20240307, claude-3-sonnet-20240229, claude-3-opus-20240229
        """
        self._model = model
        self._client: Optional[AsyncAnthropic] = None

    def _get_client(self) -> AsyncAnthropic:
        """Get or create the Anthropic client."""
        if self._client is None:
            if not settings.anthropic_api_key:
                raise LLMError("ANTHROPIC_API_KEY not configured")
            self._client = AsyncAnthropic(api_key=settings.anthropic_api_key)
        return self._client

    @property
    def model_name(self) -> str:
        """Get the model name."""
        return self._model

    async def is_available(self) -> bool:
        """Check if Claude API is available."""
        try:
            if not settings.anthropic_api_key:
                return False

            # Try a simple request to verify connectivity
            client = self._get_client()
            # We don't actually make a call here to avoid costs
            # Just check that we can create a client
            return True
        except Exception as e:
            logger.warning(f"Claude API availability check failed: {e}")
            return False

    async def generate(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        max_tokens: int = 1024,
        temperature: float = 0.7,
    ) -> LLMResponse:
        """Generate a response from Claude.

        Args:
            prompt: The user prompt
            system_prompt: Optional system prompt for context
            max_tokens: Maximum tokens in response
            temperature: Sampling temperature (0-1)

        Returns:
            LLMResponse with generated content
        """
        try:
            client = self._get_client()

            # Build the request
            kwargs = {
                "model": self._model,
                "max_tokens": max_tokens,
                "messages": [{"role": "user", "content": prompt}],
            }

            if system_prompt:
                kwargs["system"] = system_prompt

            if temperature > 0:
                kwargs["temperature"] = temperature

            logger.info(f"Sending request to Claude ({self._model})")
            response = await client.messages.create(**kwargs)

            # Extract content
            content = ""
            if response.content:
                for block in response.content:
                    if hasattr(block, "text"):
                        content += block.text

            return LLMResponse(
                content=content,
                model=response.model,
                usage={
                    "input_tokens": response.usage.input_tokens,
                    "output_tokens": response.usage.output_tokens,
                },
                stop_reason=response.stop_reason,
                raw_response=response,
            )

        except AnthropicAPIError as e:
            logger.error(f"Claude API error: {e}")
            raise LLMError(f"Claude API error: {str(e)}")
        except Exception as e:
            logger.error(f"Claude generation failed: {e}")
            raise LLMError(f"Claude generation failed: {str(e)}")


# Model presets for different use cases
CLAUDE_MODELS = {
    "fast": "claude-3-haiku-20240307",  # Fast and cheap
    "balanced": "claude-3-sonnet-20240229",  # Balance of speed and quality
    "powerful": "claude-3-opus-20240229",  # Most capable
    "default": "claude-3-haiku-20240307",
}


def get_claude_llm(preset: str = "default") -> ClaudeLLM:
    """Get a Claude LLM instance with a preset configuration.

    Args:
        preset: Model preset (fast, balanced, powerful, default)

    Returns:
        ClaudeLLM instance
    """
    model = CLAUDE_MODELS.get(preset, CLAUDE_MODELS["default"])
    return ClaudeLLM(model=model)
