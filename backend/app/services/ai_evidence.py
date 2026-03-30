"""AI-powered evidence search service for intervention effectiveness."""

import logging
import json
import re
from typing import Optional, List, Dict, Any
from dataclasses import dataclass

from app.llm.factory import get_llm
from app.llm.base import LLMError

logger = logging.getLogger(__name__)


@dataclass
class EvidenceResult:
    """Result from AI evidence search."""

    efficacy_estimate: float
    confidence: str  # "high", "medium", "low"
    summary: str
    sources: List[Dict[str, Any]]
    raw_response: Optional[str] = None


# System prompt for evidence search
EVIDENCE_SEARCH_SYSTEM_PROMPT = """You are a health economics expert specializing in analyzing intervention effectiveness.

Your task is to estimate the efficacy of health interventions based on your knowledge of:
- WHO MPOWER reports for tobacco control
- WHO SHAKE for salt reduction
- Cochrane systematic reviews
- Published meta-analyses
- WHO Best Buy interventions

When analyzing an intervention, you should:
1. Consider the specific intervention type and target disease
2. Reference known evidence from authoritative sources
3. Provide a conservative efficacy estimate (as a decimal, e.g., 0.10 for 10%)
4. Rate your confidence (high/medium/low) based on evidence quality
5. Cite specific sources when possible

IMPORTANT: Always provide your response as valid JSON with this exact structure:
{
    "efficacy_estimate": 0.10,
    "confidence": "medium",
    "summary": "Brief summary of the evidence...",
    "sources": [
        {
            "source": "WHO MPOWER 2021",
            "finding": "10% price increase reduces consumption by 4%",
            "efficacy_contribution": 0.04
        }
    ]
}"""


class AIEvidenceService:
    """Service for searching intervention effectiveness evidence using AI."""

    def __init__(self):
        # Uses LLM_PROVIDER from settings (defaults to "openai")
        self.llm = get_llm(preset="fast")

    async def search_evidence(
        self,
        intervention_type: str,
        disease: str,
        country: str,
        intervention_details: Optional[str] = None,
    ) -> EvidenceResult:
        """Search for intervention effectiveness evidence.

        Args:
            intervention_type: Type of intervention (e.g., "tobacco_tax")
            disease: Target disease (e.g., "tobacco-related diseases")
            country: Country context
            intervention_details: Additional intervention details

        Returns:
            EvidenceResult with efficacy estimate and sources
        """
        # Build the prompt
        prompt = self._build_prompt(intervention_type, disease, country, intervention_details)

        try:
            # Call LLM
            response = await self.llm.generate(
                prompt=prompt,
                system_prompt=EVIDENCE_SEARCH_SYSTEM_PROMPT,
                max_tokens=1024,
                temperature=0.3,  # Lower temperature for more consistent results
            )

            # Parse response
            result = self._parse_response(response.content)
            result.raw_response = response.content

            logger.info(
                f"Evidence search complete: efficacy={result.efficacy_estimate}, "
                f"confidence={result.confidence}"
            )

            return result

        except LLMError as e:
            logger.error(f"LLM error during evidence search: {e}")
            # Return conservative default
            return self._get_default_result(intervention_type, disease)
        except Exception as e:
            logger.error(f"Evidence search failed: {e}")
            return self._get_default_result(intervention_type, disease)

    def _build_prompt(
        self,
        intervention_type: str,
        disease: str,
        country: str,
        intervention_details: Optional[str],
    ) -> str:
        """Build the prompt for evidence search."""
        prompt = f"""Please analyze the following health intervention and estimate its efficacy:

Intervention Type: {intervention_type}
Target Disease/Condition: {disease}
Country/Region: {country}
"""

        if intervention_details:
            prompt += f"Additional Details: {intervention_details}\n"

        prompt += """
Based on available evidence from WHO reports, systematic reviews, and published studies,
please estimate the efficacy of this intervention in reducing disease incidence or mortality.

Provide your response as JSON with efficacy_estimate (0-1), confidence level, summary, and sources.
"""

        return prompt

    def _parse_response(self, content: str) -> EvidenceResult:
        """Parse the LLM response into an EvidenceResult."""
        try:
            # Try to extract JSON from the response
            json_match = re.search(r'\{[\s\S]*\}', content)
            if json_match:
                data = json.loads(json_match.group())

                # Validate efficacy estimate
                efficacy = float(data.get("efficacy_estimate", 0.10))
                efficacy = max(0.01, min(0.50, efficacy))  # Clamp to reasonable range

                return EvidenceResult(
                    efficacy_estimate=efficacy,
                    confidence=data.get("confidence", "medium"),
                    summary=data.get("summary", "Evidence analysis complete."),
                    sources=data.get("sources", []),
                )

        except json.JSONDecodeError as e:
            logger.warning(f"Failed to parse LLM response as JSON: {e}")
        except Exception as e:
            logger.warning(f"Error parsing LLM response: {e}")

        # If parsing fails, try to extract key values from text
        return self._parse_text_response(content)

    def _parse_text_response(self, content: str) -> EvidenceResult:
        """Parse a text response when JSON parsing fails."""
        # Look for percentage patterns
        efficacy_match = re.search(r'(\d+(?:\.\d+)?)\s*%', content)
        efficacy = 0.10  # Default

        if efficacy_match:
            efficacy = float(efficacy_match.group(1)) / 100
            efficacy = max(0.01, min(0.50, efficacy))

        # Determine confidence from keywords
        content_lower = content.lower()
        if any(word in content_lower for word in ["strong evidence", "high quality", "meta-analysis"]):
            confidence = "high"
        elif any(word in content_lower for word in ["limited evidence", "few studies", "uncertain"]):
            confidence = "low"
        else:
            confidence = "medium"

        return EvidenceResult(
            efficacy_estimate=efficacy,
            confidence=confidence,
            summary=content[:500] if len(content) > 500 else content,
            sources=[],
        )

    def _get_default_result(self, intervention_type: str, disease: str) -> EvidenceResult:
        """Get a conservative default result when AI search fails."""
        # Default efficacy by intervention type
        defaults = {
            "tobacco_tax": 0.10,
            "salt_reduction": 0.08,
            "screening": 0.15,
            "behavior_change": 0.05,
            "vaccination": 0.80,
            "treatment": 0.25,
        }

        intervention_key = intervention_type.lower().replace(" ", "_")
        efficacy = defaults.get(intervention_key, 0.08)

        return EvidenceResult(
            efficacy_estimate=efficacy,
            confidence="low",
            summary=(
                f"Using default efficacy estimate of {efficacy*100:.0f}% for "
                f"{intervention_type} targeting {disease}. "
                f"AI evidence search was unavailable. Please verify with literature."
            ),
            sources=[
                {
                    "source": "Default estimate",
                    "finding": "Conservative default based on intervention type",
                    "efficacy_contribution": efficacy,
                }
            ],
        )


# Singleton instance
_evidence_service: Optional[AIEvidenceService] = None


def get_evidence_service() -> AIEvidenceService:
    """Get or create the evidence service instance."""
    global _evidence_service
    if _evidence_service is None:
        _evidence_service = AIEvidenceService()
    return _evidence_service
