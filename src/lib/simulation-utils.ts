/**
 * Utility functions for simulation results display.
 */

export function formatCurrency(value: number): string {
  if (value >= 1_000_000_000) {
    return `$${(value / 1_000_000_000).toFixed(1)}B`;
  }
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(1)}K`;
  }
  return `$${value.toFixed(2)}`;
}

export function formatNumber(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}K`;
  }
  return value.toFixed(0);
}

export function getCostEffectivenessVerdict(costPerHly: number): {
  verdict: string;
  label: string;
  color: string;
} {
  if (costPerHly < 100) {
    return {
      verdict: "highly_cost_effective",
      label: "Highly Cost-Effective",
      color: "text-green-600",
    };
  }
  if (costPerHly < 500) {
    return {
      verdict: "cost_effective",
      label: "Cost-Effective",
      color: "text-green-500",
    };
  }
  if (costPerHly < 1000) {
    return {
      verdict: "moderately_cost_effective",
      label: "Moderately Cost-Effective",
      color: "text-yellow-600",
    };
  }
  return {
    verdict: "not_cost_effective",
    label: "Not Cost-Effective",
    color: "text-red-600",
  };
}
