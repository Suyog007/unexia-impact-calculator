import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProjectData } from "@/lib/types";

function HeadlineMetric({ label, value, sub, highlight }: { label: string; value: string; sub: string; highlight?: boolean }) {
  return (
    <div className={`rounded-lg px-5 py-5 text-center ${highlight ? "bg-ink text-white" : "bg-muted"}`}>
      <p className={`text-[10px] font-mono uppercase tracking-wider mb-2 ${highlight ? "text-white/40" : "text-muted-foreground"}`}>{label}</p>
      <p className={`text-3xl font-semibold tracking-tight ${highlight ? "text-cyan" : "text-foreground"}`}>{value}</p>
      <p className={`text-[10px] mt-1 ${highlight ? "text-white/30" : "text-muted-foreground"}`}>{sub}</p>
    </div>
  );
}

const AGE_DECOMP = [
  { band: "25–34", hly: "2,565", pct: 18 },
  { band: "35–44", hly: "4,560", pct: 32 },
  { band: "45–54", hly: "3,990", pct: 28 },
  { band: "55–64", hly: "2,280", pct: 16 },
  { band: "65+", hly: "855", pct: 6 },
];

const CAUSAL_DECOMP = [
  { pathway: "CVD incidence \u2193", hly: "6,413", pct: 45 },
  { pathway: "COPD incidence \u2193", hly: "3,990", pct: 28 },
  { pathway: "Lung cancer \u2193", hly: "2,565", pct: 18 },
  { pathway: "All-cause mortality \u2193", hly: "1,282", pct: 9 },
];

export function ImpactResultsSection({ project }: { project: ProjectData }) {
  return (
    <Card>
      <CardHeader className="border-b border-border px-7 flex-row items-baseline gap-3.5">
        <Badge variant="secondary" className="font-mono text-[10px] font-medium rounded px-2 py-0.5 shrink-0">02</Badge>
        <CardTitle className="text-[15px] font-semibold">Impact Results</CardTitle>
      </CardHeader>
      <CardContent className="px-7 py-6 space-y-6">
        {/* Headlines */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <HeadlineMetric highlight label="Healthy Life Years" value="14,250" sub="utility-adjusted person-years · 90% CI: 9,100–21,400" />
          <HeadlineMetric label="QALYs Gained" value="14,250" sub="quality-adjusted life years" />
          <HeadlineMetric label="DALYs Averted" value="14,250" sub="disability-adjusted life years" />
        </div>

        <div className="bg-secondary border border-primary/10 rounded-md px-4 py-3 text-[11px] text-secondary-foreground leading-relaxed">
          Under model v1 constraints (discount rate {project.discountRate}%, age weighting: {project.ageWeighting}), HLY = QALY = DALY averted.
        </div>

        {/* Trajectory placeholder */}
        <div className="bg-muted rounded-lg p-6 border border-faint">
          <p className="text-xs font-semibold text-foreground mb-4">Cumulative HLY Trajectory</p>
          <div className="h-40 flex items-end justify-between gap-1">
            {Array.from({ length: 20 }).map((_, i) => {
              const h = Math.min(100, 5 + i * 5 + Math.random() * 3);
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t-sm bg-primary/20"
                    style={{ height: `${h}%` }}
                  >
                    <div
                      className="w-full rounded-t-sm bg-primary"
                      style={{ height: `${Math.max(20, h - 15)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between mt-2 text-[9px] text-muted-foreground font-mono">
            <span>Year 0</span>
            <span>Year {project.horizon}</span>
          </div>
        </div>

        {/* Decomposition */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <p className="text-xs font-semibold text-foreground mb-3">By Age Group</p>
            <div className="space-y-2">
              {AGE_DECOMP.map((d) => (
                <div key={d.band} className="flex items-center gap-3">
                  <span className="text-[11px] text-mid w-14 shrink-0">{d.band}</span>
                  <div className="flex-1 h-4 bg-muted rounded-sm overflow-hidden">
                    <div className="h-full bg-primary/60 rounded-sm" style={{ width: `${d.pct}%` }} />
                  </div>
                  <span className="text-[11px] font-mono text-foreground w-16 text-right">{d.hly}</span>
                  <span className="text-[10px] text-muted-foreground w-8 text-right">{d.pct}%</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-foreground mb-3">By Causal Pathway</p>
            <div className="space-y-2">
              {CAUSAL_DECOMP.map((d) => (
                <div key={d.pathway} className="flex items-center gap-3">
                  <span className="text-[11px] text-mid w-36 shrink-0">{d.pathway}</span>
                  <div className="flex-1 h-4 bg-muted rounded-sm overflow-hidden">
                    <div className="h-full bg-green/50 rounded-sm" style={{ width: `${d.pct}%` }} />
                  </div>
                  <span className="text-[11px] font-mono text-foreground w-16 text-right">{d.hly}</span>
                  <span className="text-[10px] text-muted-foreground w-8 text-right">{d.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
