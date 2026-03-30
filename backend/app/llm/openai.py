"""OpenAI LLM implementation."""

import logging
from typing import Optional, Any

from openai import AsyncOpenAI, APIError as OpenAIAPIError

from app.config import get_settings
from app.llm.base import BaseLLM, LLMResponse, LLMError

settings = get_settings()
logger = logging.getLogger(__name__)


class OpenAILLM(BaseLLM):
    """OpenAI LLM implementation."""

    def __init__(self, model: str = "gpt-4o-mini"):
        """Initialize OpenAI LLM.

        Args:
            model: The OpenAI model to use. Defaults to gpt-4o-mini for speed/cost.
                   Options: gpt-4o-mini, gpt-4o, gpt-4-turbo, gpt-3.5-turbo
        """
        self._model = model
        self._client: Optional[AsyncOpenAI] = None

    def _get_client(self) -> AsyncOpenAI:
        """Get or create the OpenAI client."""
        if self._client is None:
            if not settings.openai_api_key:
                raise LLMError("OPENAI_API_KEY not configured")
            self._client = AsyncOpenAI(api_key=settings.openai_api_key)
        return self._client

    @property
    def model_name(self) -> str:
        """Get the model name."""
        return self._model

    async def is_available(self) -> bool:
        """Check if OpenAI API is available."""
        try:
            if not settings.openai_api_key:
                return False

            # Check that we can create a client
            self._get_client()
            return True
        except Exception as e:
            logger.warning(f"OpenAI API availability check failed: {e}")
            return False

    async def generate(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        max_tokens: int = 1024,
        temperature: float = 0.7,
    ) -> LLMResponse:
        """Generate a response from OpenAI.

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

            # Build messages
            messages = []
            if system_prompt:
                messages.append({"role": "system", "content": system_prompt})
            messages.append({"role": "user", "content": prompt})

            logger.info(f"Sending request to OpenAI ({self._model})")
            response = await client.chat.completions.create(
                model=self._model,
                messages=messages,
                max_tokens=max_tokens,
                temperature=temperature,
            )

            # Extract content
            content = response.choices[0].message.content or ""

            return LLMResponse(
                content=content,
                model=response.model,
                usage={
                    "input_tokens": response.usage.prompt_tokens if response.usage else 0,
                    "output_tokens": response.usage.completion_tokens if response.usage else 0,
                },
                stop_reason=response.choices[0].finish_reason,
                raw_response=response,
            )

        except OpenAIAPIError as e:
            logger.error(f"OpenAI API error: {e}")
            raise LLMError(f"OpenAI API error: {str(e)}")
        except Exception as e:
            logger.error(f"OpenAI generation failed: {e}")
            raise LLMError(f"OpenAI generation failed: {str(e)}")


# Model presets for different use cases
OPENAI_MODELS = {
    "fast": "gpt-4o-mini",  # Fast and cheap
    "balanced": "gpt-4o",  # Balance of speed and quality
    "powerful": "gpt-4-turbo",  # Most capable
    "default": "gpt-4o-mini",
}


def get_openai_llm(preset: str = "default") -> OpenAILLM:
    """Get an OpenAI LLM instance with a preset configuration.

    Args:
        preset: Model preset (fast, balanced, powerful, default)

    Returns:
        OpenAILLM instance
    """
    model = OPENAI_MODELS.get(preset, OPENAI_MODELS["default"])
    return OpenAILLM(model=model)
