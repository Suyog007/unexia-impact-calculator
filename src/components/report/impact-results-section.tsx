import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProjectData } from "@/lib/types";
import type { SimulationResult } from "@/app/actions/simulation";

function HeadlineMetric({ label, value, sub, highlight }: { label: string; value: string; sub: string; highlight?: boolean }) {
  return (
    <div className={`rounded-lg px-5 py-5 text-center ${highlight ? "bg-ink text-white" : "bg-muted"}`}>
      <p className={`text-[10px] font-mono uppercase tracking-wider mb-2 ${highlight ? "text-white/40" : "text-muted-foreground"}`}>{label}</p>
      <p className={`text-3xl font-semibold tracking-tight ${highlight ? "text-cyan" : "text-foreground"}`}>{value}</p>
      <p className={`text-[10px] mt-1 ${highlight ? "text-white/30" : "text-muted-foreground"}`}>{sub}</p>
    </div>
  );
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
          />
          <HeadlineMetric
            label="QALYs Gained"
            value={formatNumber(totalHLY)}
            sub="quality-adjusted life years"
          />
          <HeadlineMetric
            label="DALYs Averted"
            value={formatNumber(totalHLY)}
            sub="disability-adjusted life years"
          />
        </div>

        {simulation && (
          <div className="bg-secondary border border-primary/10 rounded-md px-4 py-3 text-[11px] text-secondary-foreground leading-relaxed">
            Under model v1 constraints (discount rate {discountRate}%, age weighting: {ageWeighting}), HLY = QALY = DALY averted.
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

        {/* Placeholder decomposition - would need additional backend calculations */}
        {simulation && (
          <div className="bg-secondary/50 border border-primary/10 rounded-md px-4 py-3 text-[11px] text-muted-foreground leading-relaxed">
            Note: Age group and causal pathway decomposition require additional model calculations.
            Current model provides aggregate HLY estimates.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
