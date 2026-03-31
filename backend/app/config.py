"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings from environment variables."""

    # Database
    database_url: str = "postgresql+asyncpg://user:password@localhost:5432/impact_calculator"

    # LLM
    llm_provider: str = "openai"  # "openai" or "claude"
    openai_api_key: str = ""
    anthropic_api_key: str = ""

    # External APIs
    gbd_api_base_url: str = "https://gbd-api.healthdata.org"
    un_wpp_api_base_url: str = "https://population.un.org/dataportalapi"
    gbd_api_key: str = ""
    un_api_key: str = ""

    # Application
    debug: bool = True
    app_name: str = "Health4Life Impact Calculator"
    app_version: str = "0.1.0"

    # Defaults
    vsly_default: float = 85000.0
    api_timeout_seconds: int = 30

    # Feature Flags
    use_fallback_only: bool = False

    # AI Baseline Estimation
    use_ai_baseline_estimation: bool = True
    ai_baseline_model_preset: str = "balanced"  # "fast", "balanced", "powerful"
    ai_estimation_temperature: float = 0.2
    require_review_for_ai_estimates: bool = True
    enforce_parameter_bounds: bool = True

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False


@lru_cache
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()
