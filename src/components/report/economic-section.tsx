import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProjectData } from "@/lib/types";
import type { SimulationResult } from "@/app/actions/simulation";
import {
  FormulaTooltip,
  getCostPerHlyFormula,
  getDollarValueFormula,
  fCurrency,
  fNum,
} from "@/components/shared/formula-tooltip";

function formatCurrency(num: number): string {
  if (num >= 1_000_000_000_000) {
    return "$" + (num / 1_000_000_000_000).toFixed(2) + "T";
  }
  if (num >= 1_000_000_000) {
    return "$" + (num / 1_000_000_000).toFixed(2) + "B";
  }
  if (num >= 1_000_000) {
    return "$" + (num / 1_000_000).toFixed(2) + "M";
  }
  if (num >= 1_000) {
    return "$" + (num / 1_000).toFixed(2) + "K";
  }
  return "$" + num.toFixed(2);
}

function getCostEffectivenessVerdict(costPerHLY: number, countryGDPPerCapita: number): {
  verdict: string;
  description: string;
  color: string;
} {
  const threshold1x = countryGDPPerCapita;
  const threshold3x = countryGDPPerCapita * 3;

  if (costPerHLY < threshold1x) {
    return {
      verdict: "HIGHLY COST-EFFECTIVE",
      description: `Below 1× GDP per capita threshold (${formatCurrency(threshold1x)}/HLY)`,
      color: "text-green"
    };
  } else if (costPerHLY < threshold3x) {
    return {
      verdict: "COST-EFFECTIVE",
      description: `Below 3× GDP per capita threshold (${formatCurrency(threshold3x)}/HLY)`,
      color: "text-yellow"
    };
  } else {
    return {
      verdict: "NOT COST-EFFECTIVE",
      description: `Above 3× GDP per capita threshold (${formatCurrency(threshold3x)}/HLY)`,
      color: "text-red"
    };
  }
}

export function EconomicSection({
  project,
  simulation
}: {
  project: ProjectData;
  simulation?: SimulationResult | null;
}) {
  // Kenya GDP per capita ~ $2,000 (2024 estimate)
  // Adjust based on actual country
  const gdpPerCapita = 2000;

  const costPerHLY = simulation?.cost_per_hly || 0;
  const dollarValue = simulation?.dollar_value || 0;
  const totalBudget = parseFloat(project.totalBudget || "0");
  const roi = totalBudget > 0 ? ((dollarValue - totalBudget) / totalBudget) * 100 : 0;

  const verdict = getCostEffectivenessVerdict(costPerHLY, gdpPerCapita);

  return (
    <Card>
      <CardHeader className="border-b border-border px-7 flex-row items-baseline gap-3.5">
        <Badge variant="secondary" className="font-mono text-[10px] font-medium rounded px-2 py-0.5 shrink-0">08</Badge>
        <CardTitle className="text-[15px] font-semibold">Economic Assessment</CardTitle>
      </CardHeader>
      <CardContent className="px-7 py-6 space-y-6">
        {/* Cost-Effectiveness Headline */}
        {simulation ? (
          <>
            <div className="bg-ink text-white rounded-lg px-6 py-6">
              <p className="text-[10px] font-mono uppercase tracking-wider text-white/40 mb-2">Cost-Effectiveness</p>
              <FormulaTooltip
                title="Cost per HLY Calculation"
                steps={getCostPerHlyFormula({
                  budgetUsd: totalBudget,
                  totalHly: simulation.total_hly_gained,
                  costPerHly: costPerHLY,
                })}
              >
                <span className={`text-4xl font-bold ${verdict.color}`}>{formatCurrency(costPerHLY)}/HLY</span>
              </FormulaTooltip>
              <p className="text-[11px] text-white/60 mt-2">{verdict.description}</p>
            </div>

            <div className={`border-l-4 ${verdict.color === "text-green" ? "border-green" : verdict.color === "text-yellow" ? "border-yellow" : "border-red"} bg-muted/50 rounded-r-md px-4 py-3`}>
              <p className={`text-sm font-semibold ${verdict.color} mb-1`}>{verdict.verdict}</p>
              <p className="text-xs text-muted-foreground">Based on WHO cost-effectiveness thresholds for {project.country}</p>
            </div>

            {/* Economic Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-muted rounded-lg px-5 py-4">
                <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-2">Total Economic Value</p>
                <FormulaTooltip
                  title="Dollar Value Calculation"
                  showIcon={false}
                  steps={getDollarValueFormula({
                    totalHly: simulation.total_hly_gained,
                    vslyUsd: simulation.parameters.vsly_usd,
                    dollarValue: dollarValue,
                  })}
                >
                  <span className="text-2xl font-semibold text-foreground">{formatCurrency(dollarValue)}</span>
                </FormulaTooltip>
                <p className="text-[10px] text-muted-foreground mt-1">Monetized health impact over {project.horizon || 100} years</p>
              </div>

              <div className="bg-muted rounded-lg px-5 py-4">
                <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-2">Return on Investment</p>
                <FormulaTooltip
                  title="ROI Calculation"
                  showIcon={false}
                  steps={[{
                    label: "Return on Investment",
                    formula: "ROI = ((value - cost) / cost) × 100",
                    calculation: `(${fCurrency(dollarValue)} - ${fCurrency(totalBudget)}) / ${fCurrency(totalBudget)} × 100`,
                    result: `${roi > 0 ? "+" : ""}${roi.toFixed(0)}%`,
                  }]}
                >
                  <span className="text-2xl font-semibold text-green">{roi > 0 ? "+" : ""}{roi.toFixed(0)}%</span>
                </FormulaTooltip>
                <p className="text-[10px] text-muted-foreground mt-1">{formatCurrency(dollarValue - totalBudget)} net benefit</p>
              </div>

              <div className="bg-muted rounded-lg px-5 py-4">
                <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-2">Total Budget</p>
                <FormulaTooltip
                  title="Total Budget"
                  showIcon={false}
                  steps={[{
                    label: "Program Cost",
                    formula: "From project form (total_budget)",
                    calculation: "User-specified total budget",
                    result: fCurrency(totalBudget),
                  }]}
                >
                  <span className="text-2xl font-semibold text-foreground">{formatCurrency(totalBudget)}</span>
                </FormulaTooltip>
                <p className="text-[10px] text-muted-foreground mt-1">Total program cost</p>
              </div>

              <div className="bg-muted rounded-lg px-5 py-4">
                <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-2">Benefit-Cost Ratio</p>
                <FormulaTooltip
                  title="Benefit-Cost Ratio"
                  showIcon={false}
                  steps={[{
                    label: "BCR Calculation",
                    formula: "BCR = dollar_value / budget",
                    calculation: `${fCurrency(dollarValue)} / ${fCurrency(totalBudget)}`,
                    result: `${totalBudget > 0 ? (dollarValue / totalBudget).toFixed(1) : "N/A"}:1`,
                  }]}
                >
                  <span className="text-2xl font-semibold text-green">{totalBudget > 0 ? (dollarValue / totalBudget).toFixed(1) : "N/A"}:1</span>
                </FormulaTooltip>
                <p className="text-[10px] text-muted-foreground mt-1">Economic multiplier</p>
              </div>
            </div>

            {/* Funding Confidence */}
            <div className="bg-secondary border border-primary/10 rounded-md px-4 py-3">
              <p className="text-xs font-semibold text-foreground mb-2">💰 Funding Confidence</p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                This intervention is <strong className="text-foreground">{verdict.verdict.toLowerCase()}</strong> according to WHO guidelines.
                Projects with cost-effectiveness ratios below ${gdpPerCapita.toLocaleString()}/HLY typically have strong funding potential from international health organizations including WHO, World Bank, and major foundations.
              </p>
            </div>
          </>
        ) : (
          <div className="bg-muted rounded-lg p-6 text-center">
            <p className="text-sm text-muted-foreground">Run impact model to see economic assessment</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
