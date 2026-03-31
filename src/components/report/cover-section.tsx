import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProjectData } from "@/lib/types";
import type { SimulationResult } from "@/app/actions/simulation";
import { getGroupedLabel, getLabel, HEALTH_AREA_GROUPS, FUNDER_OPTIONS, HORIZON_OPTIONS } from "@/lib/constants";

// Format large numbers with K, M, B suffixes
function formatLargeNumber(num: number): string {
  if (num >= 1e9) return `${(num / 1e9).toFixed(2)}B`;
  if (num >= 1e6) return `${(num / 1e6).toFixed(2)}M`;
  if (num >= 1e3) return `${(num / 1e3).toFixed(1)}K`;
  return num.toFixed(0);
}

// Format currency with appropriate suffix
function formatCurrency(num: number): string {
  if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
  if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
  if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
  if (num >= 1e3) return `$${(num / 1e3).toFixed(1)}K`;
  return `$${num.toFixed(2)}`;
}

function MetricCard({ label, value, unit, primary }: { label: string; value: string; unit: string; primary?: boolean }) {
  return (
    <Card className={primary ? "bg-ink text-white border-ink" : ""}>
      <CardContent className="py-5 px-5 text-center">
        <p className={`text-[10px] font-mono uppercase tracking-wider mb-2 ${primary ? "text-white/40" : "text-muted-foreground"}`}>
          {label}
        </p>
        <p className={`text-2xl font-semibold tracking-tight ${primary ? "text-cyan" : "text-foreground"}`}>
          {value}
        </p>
        <p className={`text-[10px] mt-1 ${primary ? "text-white/30" : "text-muted-foreground"}`}>
          {unit}
        </p>
      </CardContent>
    </Card>
  );
}

export function CoverSection({ project, simulation }: { project: ProjectData; simulation?: SimulationResult | null }) {
  const healthLabel = project.healthArea ? getGroupedLabel(HEALTH_AREA_GROUPS, project.healthArea) : null;
  const funderLabel = project.funder ? getLabel(FUNDER_OPTIONS as unknown as Array<{value:string;label:string}>, project.funder) : null;
  const horizonLabel = project.horizon ? getLabel(HORIZON_OPTIONS as unknown as Array<{value:string;label:string}>, project.horizon) : "100 years";
  const yearRange = project.startDate && project.endDate
    ? `${new Date(project.startDate).getFullYear()}\u2013${new Date(project.endDate).getFullYear()}`
    : null;

  return (
    <div className="space-y-6">
      {/* Hero */}
      <Card className="overflow-hidden">
        <div className="bg-ink px-8 py-10 text-center relative">
          <div className="absolute top-4 left-6 flex items-center gap-2">
            <Link href="/" className="font-mono text-[11px] text-accent-blue tracking-widest hover:text-accent-blue/80 transition-colors">UNEXIA</Link>
            <span className="text-[10px] text-white/30 font-mono">Impact Calculator &middot; Evidence Oracle</span>
          </div>

          <div className="mt-6">
            <h1 className="text-2xl md:text-3xl font-semibold text-white tracking-tight">
              {project.projectName || "Untitled Project"}
            </h1>
            {(project.country || yearRange) && (
              <p className="text-sm text-white/40 mt-2 italic">
                {project.country}{yearRange ? ` \u00b7 ${yearRange}` : ""}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
            {healthLabel && <Badge className="bg-white/10 text-white/70 border-white/10 text-[10px]">{healthLabel}</Badge>}
            {funderLabel && <Badge className="bg-white/10 text-white/70 border-white/10 text-[10px]">{funderLabel}</Badge>}
          </div>

          <div className="absolute bottom-4 right-6 flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-green animate-pulse" />
            <span className="font-mono text-[9px] text-white/30">Oracle Active</span>
          </div>
        </div>

        <CardContent className="py-2 px-4">
          <div className="flex items-center justify-between text-[10px] text-muted-foreground font-mono">
            <span>Report ID: RPT-{project.id.slice(0, 8).toUpperCase()}</span>
            <span>Generated: {new Date(project.updatedAt).toLocaleDateString()}</span>
            <span>Model v1.0.0</span>
          </div>
        </CardContent>
      </Card>

      {/* Metric cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricCard
          primary
          label="Healthy Life Years"
          value={simulation ? formatLargeNumber(simulation.total_hly_gained) : "—"}
          unit="HLY gained (projected)"
        />
        <MetricCard
          label="Monetised Value"
          value={simulation ? formatCurrency(simulation.dollar_value) : "—"}
          unit="USD (PPP-adjusted)"
        />
        <MetricCard
          label="Cost per HLY"
          value={simulation ? formatCurrency(simulation.cost_per_hly) : "—"}
          unit="per healthy life year"
        />
        <MetricCard
          label="Projection Horizon"
          value={simulation ? `${simulation.parameters.horizon_years} yr` : `${project.horizon || 100} yr`}
          unit={horizonLabel}
        />
      </div>
    </div>
  );
}
