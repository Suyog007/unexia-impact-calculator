"""AI-powered baseline data estimation service for epidemiological parameters."""

import logging
import json
import re
from typing import Optional, Dict, Any
from datetime import datetime

from app.llm.factory import get_llm
from app.llm.base import LLMError
from app.connectors.provenance import (
    DataProvenance,
    FieldEstimate,
    SourceReference,
    AIEstimationResult,
    PARAMETER_BOUNDS,
    PARAMETER_DEFAULTS,
)

logger = logging.getLogger(__name__)


# System prompt for baseline data estimation
# Encodes Jeremy's preference: WHO > IHME for some data elements
BASELINE_ESTIMATION_SYSTEM_PROMPT = """You are an expert epidemiologist and health economist with deep knowledge of global health data sources.

**PRIMARY SOURCES (in order of preference):**
1. WHO data and reports (preferred for population health metrics)
2. Country-specific national health surveys (e.g., STEPwise surveys, DHS)
3. IHME Global Burden of Disease (GBD) Study (use with caution - prefer WHO when available)
4. Cochrane Systematic Reviews
5. Published meta-analyses in peer-reviewed journals

**IMPORTANT SOURCE GUIDANCE:**
- For population-level prevalence: Prefer WHO NCD Country Profiles or national surveys over IHME/GBD
- For disability weights: GBD disability weights are acceptable as these are standardized
- For VSLY: Use country GDP per capita × 2-4 multiplier as standard approach
- For incidence/remission: Prefer WHO or national registry data when available

**YOUR TASK:**
Estimate baseline epidemiological parameters for health impact modeling. For each parameter:
1. Provide a point estimate within valid bounds
2. Rate your confidence (high/medium/low) based on evidence quality
3. Cite specific sources with publication years
4. Note any caveats, limitations, or context-specific considerations
5. Indicate if values should be reviewed by a domain expert

**PARAMETER DEFINITIONS AND VALID RANGES:**
- baseline_prevalence: Proportion of population with the condition (0.001 to 0.80)
- disability_weight: Health loss weight, 0=perfect health, 1=death equivalent (0.01 to 0.95)
- incidence_rate: Annual rate of new cases per person-year (0.0001 to 0.20)
- remission_rate: Annual rate of recovery/remission per person-year (0.0 to 0.50)
- mortality_relative_risk: Relative risk of death vs general population, 1.0=same risk (1.0 to 10.0)
- average_years_with_disease: Expected duration living with condition (1.0 to 50.0 years)
- vsly_usd: Value of Statistical Life Year in USD (5000 to 500000)

**OUTPUT FORMAT:**
Return ONLY valid JSON with this exact structure (this is a GENERIC EXAMPLE - you MUST provide country-specific estimates for the actual country requested, do NOT copy these example values):
{
    "baseline_prevalence": {
        "value": <your_estimate>,
        "confidence": "high|medium|low",
        "reasoning": "<explain your estimate with specific data sources for the REQUESTED country>",
        "sources": [
            {"name": "<source name with year>", "url": "<URL if known, or null>", "type": "who|gbd|survey|study|report"}
        ],
        "caveats": ["<any limitations>"],
        "requires_review": true|false
    },
    "disability_weight": {
        "value": <your_estimate>,
        "confidence": "high|medium|low",
        "reasoning": "<explain based on disease severity>",
        "sources": [
            {"name": "<source name>", "url": "<URL if known>", "type": "gbd|study"}
        ],
        "caveats": [],
        "requires_review": true|false
    },
    "incidence_rate": {
        "value": <your_estimate>,
        "confidence": "high|medium|low",
        "reasoning": "<explain with country-specific or regional data>",
        "sources": [
            {"name": "<source name>", "url": "<URL if known>", "type": "who|gbd|survey|study"}
        ],
        "caveats": ["<any limitations>"],
        "requires_review": true|false
    },
    "remission_rate": {
        "value": <your_estimate>,
        "confidence": "high|medium|low",
        "reasoning": "<explain based on disease natural history or treatment>",
        "sources": [
            {"name": "<source name>", "url": "<URL if known>", "type": "study|cochrane"}
        ],
        "caveats": ["<any limitations>"],
        "requires_review": true|false
    },
    "mortality_relative_risk": {
        "value": <your_estimate>,
        "confidence": "high|medium|low",
        "reasoning": "<explain mortality risk compared to general population>",
        "sources": [
            {"name": "<source name>", "url": "<URL if known>", "type": "who|study|meta-analysis"}
        ],
        "caveats": [],
        "requires_review": true|false
    },
    "average_years_with_disease": {
        "value": <your_estimate>,
        "confidence": "high|medium|low",
        "reasoning": "<explain typical disease duration>",
        "sources": [
            {"name": "<source name>", "url": "<URL if known>", "type": "study|report"}
        ],
        "caveats": ["<any limitations>"],
        "requires_review": true|false
    },
    "vsly_usd": {
        "value": <your_estimate>,
        "confidence": "high|medium|low",
        "reasoning": "<calculate from country GDP per capita × 2-4 multiplier>",
        "sources": [
            {"name": "World Bank GDP Data", "url": "https://data.worldbank.org/indicator/NY.GDP.PCAP.CD", "type": "database"},
            {"name": "WHO-CHOICE", "url": "https://www.who.int/choice", "type": "who"}
        ],
        "caveats": ["<any limitations>"],
        "requires_review": true|false
    },
    "overall_assessment": {
        "confidence": "high|medium|low",
        "caveats": ["<overall limitations>"],
        "recommendations": ["<suggestions for validation>"]
    }
}

**SOURCE URL EXAMPLES (use these actual URLs when applicable):**
- WHO NCD Country Profiles: https://www.who.int/publications/m/item/noncommunicable-diseases-country-profiles
- GBD Results Tool: https://vizhub.healthdata.org/gbd-results/
- World Bank Data: https://data.worldbank.org/
- WHO Global Health Observatory: https://www.who.int/data/gho
- Cochrane Library: https://www.cochranelibrary.com/
- PubMed (for specific studies): https://pubmed.ncbi.nlm.nih.gov/

**IMPORTANT:** The above is a TEMPLATE showing the required JSON structure. You MUST:
1. Replace ALL <placeholders> with actual values based on your knowledge
2. Provide COUNTRY-SPECIFIC estimates for the country in the user's request
3. Use CURRENT data sources (prefer 2020-2024 publications)
4. DO NOT use placeholder text like "<your_estimate>" in your response
5. Include actual URLs for sources when you know them - use null if URL is unknown
6. Source "type" helps categorize: who, gbd, survey, study, report, database, cochrane, meta-analysis

**CRITICAL RULES:**
1. Be CONSERVATIVE - when uncertain, use estimates that will not overstate intervention impact
2. NEVER fabricate sources - only cite actual publications you know exist
3. If data is truly unavailable, say so and provide regional/global defaults with clear caveats
4. For low-confidence estimates, always set requires_review=true
5. Include at least one caveat for any estimate with confidence < "high"
6. Cite publication years in sources when known"""


class AIBaselineDataService:
    """Service for AI-assisted baseline data estimation."""

    def __init__(self):
        # Use balanced model for accuracy (not fast/cheap)
        self.llm = get_llm(preset="balanced")

    async def estimate_baseline_data(
        self,
        country: str,
        disease: str,
        intervention_type: Optional[str] = None,
        intervention_details: Optional[str] = None,
        existing_data: Optional[Dict[str, Any]] = None,
    ) -> AIEstimationResult:
        """Estimate baseline epidemiological parameters using AI.

        Args:
            country: Country name or ISO code
            disease: Disease/condition identifier
            intervention_type: Type of intervention (for context)
            intervention_details: Additional intervention context
            existing_data: Any existing partial data to augment

        Returns:
            AIEstimationResult with all estimated parameters
        """
        prompt = self._build_estimation_prompt(
            country, disease, intervention_type, intervention_details, existing_data
        )

        try:
            response = await self.llm.generate(
                prompt=prompt,
                system_prompt=BASELINE_ESTIMATION_SYSTEM_PROMPT,
                max_tokens=2048,
                temperature=0.2,  # Low temperature for consistency
            )

            result = self._parse_estimation_response(response.content, country, disease)
            result.raw_llm_response = response.content
            result.model_used = self.llm.model_name
            result.intervention_context = intervention_details

            # Apply conservative bounds validation
            self._validate_and_clamp_bounds(result)

            # Flag low-confidence estimates for review
            self._flag_for_review(result)

            logger.info(
                f"AI baseline estimation complete for {country}/{disease}: "
                f"confidence={result.overall_confidence}, "
                f"fields_requiring_review={result.get_fields_requiring_review()}"
            )

            return result

        except LLMError as e:
            logger.error(f"LLM error during baseline estimation: {e}")
            return self._get_default_estimates(country, disease)
        except Exception as e:
            logger.error(f"Baseline estimation failed: {e}")
            return self._get_default_estimates(country, disease)

    def _build_estimation_prompt(
        self,
        country: str,
        disease: str,
        intervention_type: Optional[str],
        intervention_details: Optional[str],
        existing_data: Optional[Dict[str, Any]],
    ) -> str:
        """Build the prompt for baseline estimation."""
        prompt = f"""Please estimate baseline epidemiological parameters for:

Country: {country}
Disease/Condition: {disease}
"""

        if intervention_type:
            prompt += f"Intervention Type: {intervention_type}\n"
        if intervention_details:
            prompt += f"Intervention Context: {intervention_details}\n"

        if existing_data:
            prompt += "\nExisting data (you may use these as reference but still provide your estimates):\n"
            for key, value in existing_data.items():
                if value is not None:
                    prompt += f"- {key}: {value}\n"

        prompt += """
Please provide estimates for ALL seven parameters listed in the system prompt.
Use the most current authoritative sources available, with preference for WHO data.
Focus on country-specific data where available, falling back to regional or global estimates when necessary.

Ensure your response is valid JSON matching the exact structure specified.
"""

        return prompt

    def _parse_estimation_response(
        self, content: str, country: str, disease: str
    ) -> AIEstimationResult:
        """Parse LLM response into AIEstimationResult."""
        try:
            # Extract JSON from response
            json_match = re.search(r"\{[\s\S]*\}", content)
            if json_match:
                data = json.loads(json_match.group())

                # Parse each field
                fields = {}
                field_names = [
                    "baseline_prevalence",
                    "disability_weight",
                    "incidence_rate",
                    "remission_rate",
                    "mortality_relative_risk",
                    "average_years_with_disease",
                    "vsly_usd",
                ]

                for field_name in field_names:
                    if field_name in data and isinstance(data[field_name], dict):
                        field_data = data[field_name]
                        # Parse sources - can be list of strings or list of objects
                        raw_sources = field_data.get("sources", [])
                        sources = [SourceReference.from_dict(s) for s in raw_sources]

                        fields[field_name] = FieldEstimate(
                            value=float(field_data.get("value", PARAMETER_DEFAULTS[field_name])),
                            provenance=DataProvenance.AI_ESTIMATED,
                            confidence=field_data.get("confidence", "low"),
                            reasoning=field_data.get("reasoning"),
                            sources=sources,
                            caveats=field_data.get("caveats", []),
                            bounds=PARAMETER_BOUNDS.get(field_name),
                            requires_review=field_data.get("requires_review", False),
                        )
                    else:
                        fields[field_name] = self._get_default_field(field_name)

                # Parse overall assessment
                overall = data.get("overall_assessment", {})

                return AIEstimationResult(
                    country=country,
                    disease=disease,
                    overall_confidence=overall.get("confidence", "medium"),
                    overall_caveats=overall.get("caveats", []),
                    recommendations=overall.get("recommendations", []),
                    **fields,
                )

        except json.JSONDecodeError as e:
            logger.warning(f"Failed to parse AI response as JSON: {e}")
        except (KeyError, TypeError, ValueError) as e:
            logger.warning(f"Error parsing AI response structure: {e}")

        return self._get_default_estimates(country, disease)

    def _validate_and_clamp_bounds(self, result: AIEstimationResult) -> None:
        """Validate estimates against conservative bounds."""
        for field_name, bounds in PARAMETER_BOUNDS.items():
            estimate = getattr(result, field_name)
            lower, upper = bounds

            if estimate.value < lower or estimate.value > upper:
                original = estimate.value
                estimate.value = max(lower, min(upper, estimate.value))
                estimate.caveats.append(
                    f"Value clamped from {original:.4f} to {estimate.value:.4f} "
                    f"(valid range: {lower}-{upper})"
                )
                estimate.requires_review = True
                logger.warning(
                    f"Clamped {field_name} from {original} to {estimate.value} "
                    f"(bounds: {lower}-{upper})"
                )

    def _flag_for_review(self, result: AIEstimationResult) -> None:
        """Flag low-confidence estimates for user review."""
        field_names = [
            "baseline_prevalence",
            "disability_weight",
            "incidence_rate",
            "remission_rate",
            "mortality_relative_risk",
            "average_years_with_disease",
            "vsly_usd",
        ]

        for field_name in field_names:
            estimate = getattr(result, field_name)

            # Flag if confidence is low
            if estimate.confidence == "low":
                estimate.requires_review = True

            # Flag if no sources cited
            if not estimate.sources:
                estimate.requires_review = True
                if "No specific sources cited" not in estimate.caveats:
                    estimate.caveats.append("No specific sources cited")

    def _get_default_field(self, field_name: str) -> FieldEstimate:
        """Get conservative default for a field."""
        return FieldEstimate(
            value=PARAMETER_DEFAULTS.get(field_name, 0.0),
            provenance=DataProvenance.DEFAULT,
            confidence="low",
            reasoning="Using conservative default - AI estimation failed to provide value",
            sources=[],
            caveats=["Default value - requires validation with authoritative sources"],
            bounds=PARAMETER_BOUNDS.get(field_name),
            requires_review=True,
        )

    def _get_default_estimates(self, country: str, disease: str) -> AIEstimationResult:
        """Return conservative defaults when AI estimation fails."""
        logger.warning(f"Using default estimates for {country}/{disease} - AI estimation failed")

        return AIEstimationResult(
            country=country,
            disease=disease,
            baseline_prevalence=self._get_default_field("baseline_prevalence"),
            disability_weight=self._get_default_field("disability_weight"),
            incidence_rate=self._get_default_field("incidence_rate"),
            remission_rate=self._get_default_field("remission_rate"),
            mortality_relative_risk=self._get_default_field("mortality_relative_risk"),
            average_years_with_disease=self._get_default_field("average_years_with_disease"),
            vsly_usd=self._get_default_field("vsly_usd"),
            overall_confidence="low",
            overall_caveats=["AI estimation failed - using conservative defaults"],
            recommendations=["All values require validation with authoritative data sources"],
            timestamp=datetime.utcnow().isoformat(),
        )


# Singleton instance
_ai_baseline_service: Optional[AIBaselineDataService] = None


def get_ai_baseline_service() -> AIBaselineDataService:
    """Get or create the AI baseline service instance."""
    global _ai_baseline_service
    if _ai_baseline_service is None:
        _ai_baseline_service = AIBaselineDataService()
    return _ai_baseline_service
