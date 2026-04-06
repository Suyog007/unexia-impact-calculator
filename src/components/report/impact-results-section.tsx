import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProjectData } from "@/lib/types";
import type { SimulationResult } from "@/app/actions/simulation";
import {
  FormulaTooltip,
  getHlyFormula,
  type FormulaStep,
  fNum,
  fPct,
} from "@/components/shared/formula-tooltip";

function HeadlineMetric({ label, value, sub, highlight, formulaTitle, formulaSteps }: {
  label: string;
  value: string;
  sub: string;
  highlight?: boolean;
  formulaTitle?: string;
  formulaSteps?: FormulaStep[];
}) {
  const valueElement = (
    <span className={`text-3xl font-semibold tracking-tight ${highlight ? "text-cyan" : "text-foreground"}`}>{value}</span>
  );

  return (
    <div className={`rounded-lg px-5 py-5 text-center ${highlight ? "bg-ink text-white" : "bg-muted"}`}>
      <p className={`text-[10px] font-mono uppercase tracking-wider mb-2 ${highlight ? "text-white/40" : "text-muted-foreground"}`}>{label}</p>
      {formulaTitle && formulaSteps ? (
        <FormulaTooltip title={formulaTitle} steps={formulaSteps}>
          {valueElement}
        </FormulaTooltip>
      ) : (
        valueElement
      )}
      <p className={`text-[10px] mt-1 ${highlight ? "text-white/30" : "text-muted-foreground"}`}>{sub}</p>
    </div>
  );
}

function SecondaryMetric({ label, value, sub, formulaTitle, formulaSteps }: {
  label: string;
  value: string;
  sub?: string;
  formulaTitle?: string;
  formulaSteps?: FormulaStep[];
}) {
  const valueElement = <span className="text-lg font-semibold text-foreground">{value}</span>;

  return (
    <div className="bg-muted/50 rounded-md px-4 py-3 text-center">
      <p className="text-[9px] font-mono uppercase tracking-wider mb-1 text-muted-foreground">{label}</p>
      {formulaTitle && formulaSteps ? (
        <FormulaTooltip title={formulaTitle} steps={formulaSteps}>
          {valueElement}
        </FormulaTooltip>
      ) : (
        valueElement
      )}
      {sub && <p className="text-[9px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

function ComparisonCard({ label, primary, secondary, primaryLabel, secondaryLabel }: {
  label: string;
  primary: number;
  secondary: number;
  primaryLabel: string;
  secondaryLabel: string;
}) {
  const diff = primary - secondary;
  const diffPercent = secondary !== 0 ? ((diff / secondary) * 100) : 0;

  return (
    <div className="bg-muted/50 rounded-lg p-4 border border-faint">
      <p className="text-[10px] font-mono uppercase tracking-wider mb-3 text-muted-foreground">{label}</p>
      <div className="flex items-end gap-4">
        <div className="flex-1">
          <p className="text-2xl font-semibold text-foreground">{formatNumber(primary)}</p>
          <p className="text-[9px] text-muted-foreground mt-1">{primaryLabel}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-medium text-muted-foreground">{formatNumber(secondary)}</p>
          <p className="text-[9px] text-muted-foreground mt-1">{secondaryLabel}</p>
        </div>
      </div>
      {diff !== 0 && (
        <div className="mt-2 pt-2 border-t border-faint">
          <p className={`text-[10px] font-medium ${diff > 0 ? 'text-green-600' : 'text-amber-600'}`}>
            {diff > 0 ? '+' : ''}{formatNumber(Math.abs(diff))} ({diffPercent > 0 ? '+' : ''}{diffPercent.toFixed(1)}%)
          </p>
        </div>
      )}
    </div>
  );
}

function HorizontalBarChart({ data, maxValue }: { data: { label: string; value: number }[]; maxValue?: number }) {
  const max = maxValue ?? Math.max(...data.map(d => d.value), 1);

  return (
    <div className="space-y-2">
      {data.map((item, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="w-16 text-[10px] font-mono text-muted-foreground text-right shrink-0">
            {item.label}
          </div>
          <div className="flex-1 h-5 bg-muted/30 rounded-sm overflow-hidden">
            <div
              className="h-full bg-primary/60 rounded-sm transition-all duration-500"
              style={{ width: `${Math.max(2, (item.value / max) * 100)}%` }}
            />
          </div>
          <div className="w-16 text-[11px] font-semibold text-foreground">
            {formatNumber(item.value)}
          </div>
        </div>
      ))}
    </div>
  );
}

function getEngineDisplayName(engine?: string): string {
  switch (engine) {
    case 'matrix_exponential':
      return 'Matrix Exponential';
    case 'discrete_time':
      return 'Discrete-Time';
    case 'simplified':
      return 'Simplified Formula';
    default:
      return 'Standard';
  }
}

function formatNumber(num: number): string {
  if (num >= 1_000_000_000) {
    return (num / 1_000_000_000).toFixed(2) + "B";
  }
  if (num >= 1_000_000) {
    return (num / 1_000_000).toFixed(2) + "M";
  }
  if (num >= 1_000) {
    return (num / 1_000).toFixed(2) + "K";
  }
  return num.toFixed(0);
}

export function ImpactResultsSection({
  project,
  simulation
}: {
  project: ProjectData;
  simulation?: SimulationResult | null;
}) {
  // Use simulation data if available, otherwise show placeholder
  const totalHLY = simulation?.total_hly_gained || 0;
  const yearlyImpact = simulation?.yearly_impact || [];
  const discountRate = project.discountRate || "3";
  const ageWeighting = project.ageWeighting || "uniform";

  return (
    <Card>
      <CardHeader className="border-b border-border px-7 flex-row items-baseline gap-3.5">
        <Badge variant="secondary" className="font-mono text-[10px] font-medium rounded px-2 py-0.5 shrink-0">02</Badge>
        <CardTitle className="text-[15px] font-semibold">Impact Results</CardTitle>
      </CardHeader>
      <CardContent className="px-7 py-6 space-y-6">
        {/* Headlines */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <HeadlineMetric
            highlight
            label="Healthy Life Years"
            value={formatNumber(totalHLY)}
            sub={simulation ? "utility-adjusted person-years" : "Run impact model to see results"}
            formulaTitle={simulation ? "HLY Calculation" : undefined}
            formulaSteps={simulation ? getHlyFormula({
              targetPopulation: simulation.parameters.target_population,
              baselinePrevalence: simulation.parameters.baseline_prevalence,
              efficacy: simulation.parameters.efficacy,
              coverageRate: simulation.parameters.coverage_rate,
              implementationFactor: simulation.parameters.implementation_factor,
              disabilityWeight: simulation.parameters.disability_weight,
              avgYearsWithDisease: 10,
              horizonYears: simulation.parameters.horizon_years,
              totalHly: simulation.total_hly_gained,
            }) : undefined}
          />
          <HeadlineMetric
            label="QALYs Gained"
            value={formatNumber(totalHLY)}
            sub="quality-adjusted life years"
            formulaTitle={simulation ? "QALY = HLY" : undefined}
            formulaSteps={simulation ? [{
              label: "QALY Equivalence",
              formula: "QALY = HLY (under current model)",
              calculation: "With uniform age weighting",
              result: formatNumber(totalHLY),
            }] : undefined}
          />
          <HeadlineMetric
            label="DALYs Averted"
            value={formatNumber(totalHLY)}
            sub="disability-adjusted life years"
            formulaTitle={simulation ? "DALY = HLY" : undefined}
            formulaSteps={simulation ? [{
              label: "DALY Equivalence",
              formula: "DALYs averted = HLY gained",
              calculation: "Under model v1 constraints",
              result: formatNumber(totalHLY),
            }] : undefined}
          />
        </div>

        {simulation && (
          <div className="bg-secondary border border-primary/10 rounded-md px-4 py-3 text-[11px] text-secondary-foreground leading-relaxed flex items-center justify-between">
            <span>
              Under model v1 constraints (discount rate {discountRate}%, age weighting: {ageWeighting}), HLY = QALY = DALY averted.
            </span>
            {(simulation.simulation_type === 'life_table' || simulation.engine) && (
              <Badge variant="outline" className="ml-2 text-[9px] font-mono">
                {getEngineDisplayName(simulation.engine)}
              </Badge>
            )}
          </div>
        )}

        {/* Life Table Enhanced Outputs */}
        {simulation?.near_term_hly !== null && simulation?.near_term_hly !== undefined && (
          <div className="space-y-4">
            <p className="text-xs font-semibold text-foreground">Impact Breakdown</p>

            {/* Comparison Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <ComparisonCard
                label="Time Horizon Comparison"
                primary={totalHLY}
                secondary={simulation.near_term_hly}
                primaryLabel="Total (full horizon)"
                secondaryLabel="Near-term (10 years)"
              />
              <ComparisonCard
                label="Discounting Effect"
                primary={totalHLY}
                secondary={simulation.hly_discounted || 0}
                primaryLabel="Undiscounted"
                secondaryLabel={`Discounted (${discountRate}%)`}
              />
            </div>

            {/* Secondary Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <SecondaryMetric
                label="Near-Term (10yr)"
                value={formatNumber(simulation.near_term_hly)}
                sub="HLY gained"
                formulaTitle="Near-Term Impact"
                formulaSteps={[{
                  label: "First 10 Years",
                  formula: "Sum of HLY for years 1-10",
                  calculation: "HLY accumulated in near-term horizon",
                  result: formatNumber(simulation.near_term_hly),
                }]}
              />
              <SecondaryMetric
                label="Discounted HLY"
                value={formatNumber(simulation.hly_discounted || 0)}
                sub={`at ${discountRate}% rate`}
                formulaTitle="Time-Discounted HLY"
                formulaSteps={[{
                  label: "Discounting Formula",
                  formula: "HLY_disc = Σ(HLY_t / (1+r)^t)",
                  calculation: `Discounted at ${discountRate}% per year`,
                  result: formatNumber(simulation.hly_discounted || 0),
                }]}
              />
              <SecondaryMetric
                label="Cases Prevented"
                value={formatNumber(simulation.cases_prevented_total || 0)}
                sub="total over horizon"
                formulaTitle="Total Cases Prevented"
                formulaSteps={[{
                  label: "Cumulative Prevention",
                  formula: "Σ(cases_prevented × ramp_factor)",
                  calculation: "Summed across all years",
                  result: formatNumber(simulation.cases_prevented_total || 0),
                }]}
              />
              <SecondaryMetric
                label="Deaths Prevented"
                value={formatNumber(simulation.deaths_prevented_total || 0)}
                sub="total over horizon"
                formulaTitle="Deaths Prevented"
                formulaSteps={[{
                  label: "Mortality Reduction",
                  formula: "From reduced disease burden",
                  calculation: "Via life table mortality rates",
                  result: formatNumber(simulation.deaths_prevented_total || 0),
                }]}
              />
            </div>
          </div>
        )}

        {/* Decade-by-Decade Breakdown */}
        {simulation?.hly_by_decade && Object.keys(simulation.hly_by_decade).length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-foreground">HLY by Decade</p>
              <p className="text-[9px] text-muted-foreground">Years from project start</p>
            </div>
            <div className="bg-muted rounded-lg p-4 border border-faint">
              <HorizontalBarChart
                data={Object.entries(simulation.hly_by_decade as Record<string, number>)
                  .slice(0, 10)
                  .map(([decade, hly]) => ({
                    label: parseInt(decade) === 0 ? 'Yr 1-10' : `Yr ${parseInt(decade) + 1}-${parseInt(decade) + 10}`,
                    value: hly,
                  }))}
              />
            </div>
          </div>
        )}

        {/* Age Cohort Breakdown */}
        {simulation?.cohort_breakdown && Object.keys(simulation.cohort_breakdown).length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-foreground">HLY by Age Group</p>
              <p className="text-[9px] text-muted-foreground">Distribution across cohorts</p>
            </div>
            <div className="bg-muted rounded-lg p-4 border border-faint">
              <HorizontalBarChart
                data={Object.entries(simulation.cohort_breakdown as Record<string, number>)
                  .map(([ageGroup, hly]) => ({
                    label: ageGroup,
                    value: hly,
                  }))}
              />
            </div>
          </div>
        )}

        {/* Trajectory */}
        {yearlyImpact.length > 0 ? (
          <div className="bg-muted rounded-lg p-6 border border-faint">
            <p className="text-xs font-semibold text-foreground mb-4">Cumulative HLY Trajectory</p>
            <div className="h-40 flex items-end justify-between gap-1">
              {yearlyImpact.slice(0, 20).map((year, i) => {
                const maxCumulative = Math.max(...yearlyImpact.slice(0, 20).map(y => y.cumulative_hly));
                const height = (year.cumulative_hly / maxCumulative) * 100;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div
                      className="w-full rounded-t-sm bg-primary/20"
                      style={{ height: `${height}%` }}
                    >
                      <div
                        className="w-full rounded-t-sm bg-primary"
                        style={{ height: `${Math.max(20, height - 15)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between mt-2 text-[9px] text-muted-foreground font-mono">
              <span>Year 0</span>
              <span>Year {project.horizon || 100}</span>
            </div>
          </div>
        ) : (
          <div className="bg-muted rounded-lg p-6 border border-faint text-center">
            <p className="text-sm text-muted-foreground">Run impact model to see trajectory data</p>
          </div>
        )}

        {/* Model Information */}
        {simulation && simulation.engine === 'matrix_exponential' && (
          <div className="bg-secondary/50 border border-primary/10 rounded-md px-4 py-3 text-[11px] text-muted-foreground leading-relaxed">
            <span className="font-medium text-secondary-foreground">Calculation Method:</span>{' '}
            Multi-state life table using matrix exponential propagation with quadrature integration for person-time.
            Age cohort breakdown reflects cumulative HLY gained across the simulation horizon by age group.
          </div>
        )}
        {simulation && simulation.engine !== 'matrix_exponential' && (
          <div className="bg-secondary/50 border border-primary/10 rounded-md px-4 py-3 text-[11px] text-muted-foreground leading-relaxed">
            <span className="font-medium text-secondary-foreground">Note:</span>{' '}
            For full age cohort and decade breakdown, enable the life table engine with matrix exponential calculations.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
