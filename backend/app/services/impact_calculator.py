"""Impact calculator service implementing simplified HLY calculation."""

import logging
from dataclasses import dataclass
from typing import Optional, List, Dict, Any

logger = logging.getLogger(__name__)


@dataclass
class ImpactCalculationInput:
    """Input parameters for impact calculation."""

    # Population parameters
    target_population: int
    baseline_prevalence: float

    # Disease parameters
    disability_weight: float
    average_years_with_disease: float

    # Intervention parameters
    efficacy: float
    coverage_rate: float
    implementation_factor: float

    # Economic parameters
    budget_usd: float
    vsly_usd: float

    # Time parameters
    horizon_years: int = 100
    ramp_up_years: int = 3


@dataclass
class YearlyResult:
    """Result for a single year."""

    year: int
    ramp_up_factor: float
    cases_prevented: float
    hly_gained: float
    cumulative_hly: float


@dataclass
class ImpactCalculationResult:
    """Complete result of impact calculation."""

    # Input parameters (for transparency)
    target_population: int
    baseline_prevalence: float
    disability_weight: float
    efficacy: float
    coverage_rate: float
    implementation_factor: float
    adjusted_effect: float
    utility_gain: float
    vsly_usd: float
    horizon_years: int

    # Core results
    cases_prevented_per_year: float
    total_hly_gained: float
    dollar_value: float
    cost_per_hly: float

    # Yearly breakdown
    yearly_results: List[YearlyResult]


class ImpactCalculator:
    """Calculator for health impact in terms of Healthy Life Years (HLY).

    Implements the simplified HLY formula from the development plan:

    1. Population-level effect:
       adjusted_effect = efficacy * coverage_rate * implementation_factor

    2. Cases prevented per year:
       cases_prevented = target_population * baseline_prevalence * adjusted_effect

    3. HLY per case prevented:
       utility_gain = 1 - disability_weight
       hly_per_case = average_years_with_disease * utility_gain

    4. Total HLY (with ramp-up over horizon):
       total_hly = sum(cases_prevented * ramp_up_factor[year] * hly_per_case
                       for year in range(horizon_years))

    5. Dollar value:
       dollar_value = total_hly * vsly
       cost_per_hly = budget / total_hly
    """

    def __init__(self):
        pass

    def _get_ramp_up_factor(self, year: int, ramp_up_years: int = 3) -> float:
        """Get the ramp-up factor for a given year.

        Year 0: 0% effect (implementation)
        Year 1: 33% effect
        Year 2: 67% effect
        Year 3+: 100% effect
        """
        if year == 0:
            return 0.0
        elif year < ramp_up_years:
            return year / ramp_up_years
        else:
            return 1.0

    def calculate(self, input_params: ImpactCalculationInput) -> ImpactCalculationResult:
        """Calculate the impact of an intervention.

        Args:
            input_params: Input parameters for the calculation

        Returns:
            ImpactCalculationResult with all calculated values
        """
        logger.info(f"Calculating impact for target population: {input_params.target_population}")

        # Step 1: Calculate adjusted effect (population-level)
        adjusted_effect = (
            input_params.efficacy
            * input_params.coverage_rate
            * input_params.implementation_factor
        )
        logger.debug(f"Adjusted effect: {adjusted_effect:.4f} "
                    f"({input_params.efficacy} * {input_params.coverage_rate} * {input_params.implementation_factor})")

        # Step 2: Calculate cases prevented per year (at full effect)
        cases_prevented_per_year = (
            input_params.target_population
            * input_params.baseline_prevalence
            * adjusted_effect
        )
        logger.debug(f"Cases prevented per year (full effect): {cases_prevented_per_year:.0f}")

        # Step 3: Calculate utility gain (HLY per case prevented)
        utility_gain = 1.0 - input_params.disability_weight
        hly_per_case = input_params.average_years_with_disease * utility_gain
        logger.debug(f"Utility gain: {utility_gain:.2f}, HLY per case: {hly_per_case:.2f}")

        # Step 4: Calculate total HLY over horizon with ramp-up
        yearly_results = []
        cumulative_hly = 0.0

        for year in range(input_params.horizon_years):
            ramp_up_factor = self._get_ramp_up_factor(year, input_params.ramp_up_years)

            # Cases prevented this year (adjusted for ramp-up)
            cases_this_year = cases_prevented_per_year * ramp_up_factor

            # HLY gained this year
            hly_this_year = cases_this_year * hly_per_case

            # Update cumulative
            cumulative_hly += hly_this_year

            yearly_results.append(YearlyResult(
                year=year,
                ramp_up_factor=ramp_up_factor,
                cases_prevented=cases_this_year,
                hly_gained=hly_this_year,
                cumulative_hly=cumulative_hly,
            ))

        total_hly_gained = cumulative_hly
        logger.info(f"Total HLY gained over {input_params.horizon_years} years: {total_hly_gained:.0f}")

        # Step 5: Calculate dollar value
        dollar_value = total_hly_gained * input_params.vsly_usd

        # Calculate cost per HLY (avoid division by zero)
        if total_hly_gained > 0:
            cost_per_hly = input_params.budget_usd / total_hly_gained
        else:
            cost_per_hly = float("inf")

        logger.info(f"Dollar value: ${dollar_value:,.0f}, Cost per HLY: ${cost_per_hly:.2f}")

        return ImpactCalculationResult(
            target_population=input_params.target_population,
            baseline_prevalence=input_params.baseline_prevalence,
            disability_weight=input_params.disability_weight,
            efficacy=input_params.efficacy,
            coverage_rate=input_params.coverage_rate,
            implementation_factor=input_params.implementation_factor,
            adjusted_effect=adjusted_effect,
            utility_gain=utility_gain,
            vsly_usd=input_params.vsly_usd,
            horizon_years=input_params.horizon_years,
            cases_prevented_per_year=cases_prevented_per_year,
            total_hly_gained=total_hly_gained,
            dollar_value=dollar_value,
            cost_per_hly=cost_per_hly,
            yearly_results=yearly_results,
        )

    def get_cost_effectiveness_verdict(self, cost_per_hly: float) -> str:
        """Get a verdict on cost-effectiveness based on cost per HLY.

        Based on WHO recommendations:
        - < 1x GDP per capita: Highly cost-effective
        - 1-3x GDP per capita: Cost-effective
        - > 3x GDP per capita: Not cost-effective

        For simplicity, using approximate thresholds:
        - < $100: Highly cost-effective
        - $100-500: Cost-effective
        - $500-1000: Moderately cost-effective
        - > $1000: Not cost-effective
        """
        if cost_per_hly < 100:
            return "highly_cost_effective"
        elif cost_per_hly < 500:
            return "cost_effective"
        elif cost_per_hly < 1000:
            return "moderately_cost_effective"
        else:
            return "not_cost_effective"

    def format_verdict(self, verdict: str) -> str:
        """Format verdict for display."""
        verdicts = {
            "highly_cost_effective": "Highly Cost-Effective",
            "cost_effective": "Cost-Effective",
            "moderately_cost_effective": "Moderately Cost-Effective",
            "not_cost_effective": "Not Cost-Effective",
        }
        return verdicts.get(verdict, verdict)


# Singleton instance
_calculator: Optional[ImpactCalculator] = None


def get_impact_calculator() -> ImpactCalculator:
    """Get or create the impact calculator instance."""
    global _calculator
    if _calculator is None:
        _calculator = ImpactCalculator()
    return _calculator
