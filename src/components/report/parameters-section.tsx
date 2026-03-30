import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProjectData } from "@/lib/types";
import type { SimulationResult } from "@/app/actions/simulation";

function ParamRow({ label, value, unit }: { label: string; value: string | number; unit?: string }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-border/40 last:border-0">
      <span className="text-[11px] text-mid">{label}</span>
      <span className="text-[11px] font-mono text-foreground">
        {value}
        {unit && <span className="text-muted-foreground ml-1">{unit}</span>}
      </span>
    </div>
  );
}

export function ParametersSection({
  project,
  simulation
}: {
  project: ProjectData;
  simulation?: SimulationResult | null;
}) {
  const params = simulation?.parameters;

  return (
    <Card>
      <CardHeader className="border-b border-border px-7 flex-row items-baseline gap-3.5">
        <Badge variant="secondary" className="font-mono text-[10px] font-medium rounded px-2 py-0.5 shrink-0">05</Badge>
        <CardTitle className="text-[15px] font-semibold">Model Parameters</CardTitle>
      </CardHeader>
      <CardContent className="px-7 py-6 space-y-5">
        {params ? (
          <>
            {/* Epidemiological Parameters */}
            <div>
              <p className="text-xs font-semibold text-foreground mb-3">Epidemiological Inputs</p>
              <div className="bg-muted rounded-lg px-4 py-2">
                <ParamRow label="Target Population" value={params.target_population.toLocaleString()} unit="people" />
                <ParamRow label="Baseline Prevalence" value={(params.baseline_prevalence * 100).toFixed(1)} unit="%" />
                <ParamRow label="Disability Weight" value={params.disability_weight.toFixed(3)} unit="(0-1 scale)" />
                <ParamRow label="Intervention Efficacy" value={(params.efficacy * 100).toFixed(1)} unit="%" />
              </div>
            </div>

            {/* Program Parameters */}
            <div>
              <p className="text-xs font-semibold text-foreground mb-3">Program Implementation</p>
              <div className="bg-muted rounded-lg px-4 py-2">
                <ParamRow label="Coverage Rate" value={(params.coverage_rate * 100).toFixed(1)} unit="%" />
                <ParamRow label="Implementation Factor" value={(params.implementation_factor * 100).toFixed(0)} unit="%" />
                <ParamRow label="Adjusted Effect" value={(params.adjusted_effect * 100).toFixed(2)} unit="%" />
                <ParamRow label="Utility Gain per Case" value={params.utility_gain.toFixed(3)} />
              </div>
            </div>

            {/* Economic Parameters */}
            <div>
              <p className="text-xs font-semibold text-foreground mb-3">Economic Valuation</p>
              <div className="bg-muted rounded-lg px-4 py-2">
                <ParamRow label="Value of Statistical Life Year" value={`$${params.vsly_usd.toLocaleString()}`} />
                <ParamRow label="Time Horizon" value={params.horizon_years} unit="years" />
                <ParamRow label="Discount Rate" value={project.discountRate || "3"} unit="%" />
              </div>
            </div>

            {/* Data Sources */}
            {simulation.data_sources && (
              <div className="bg-secondary border border-primary/10 rounded-md px-4 py-3">
                <p className="text-xs font-semibold text-foreground mb-2">Data Sources Used:</p>
                <div className="space-y-1">
                  <p className="text-[10px] text-muted-foreground">
                    • GBD Prevalence: <span className="text-mid">{simulation.data_sources.sources?.gbd_prevalence ? "✓" : "Fallback"}</span>
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    • UN Population Data: <span className="text-mid">{simulation.data_sources.sources?.un_population ? "✓" : "Fallback"}</span>
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    • Static Fallback: <span className="text-mid">{simulation.data_sources.sources?.static_fallback ? "✓" : "—"}</span>
                  </p>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="bg-muted rounded-lg p-6 text-center">
            <p className="text-sm text-muted-foreground">Run impact model to see parameter details</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
