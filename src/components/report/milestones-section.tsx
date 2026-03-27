import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProjectData } from "@/lib/types";

const MILESTONE_STATUS = ["verified", "pending", "future"] as const;
const STATUS_STYLES: Record<string, { dot: string; badge: string; label: string }> = {
  verified: { dot: "bg-green", badge: "bg-green-bg text-green", label: "Verified" },
  pending: { dot: "bg-amber", badge: "bg-amber-bg text-[#92400E]", label: "Pending" },
  future: { dot: "bg-faint", badge: "bg-faint text-mid", label: "Future" },
};

export function MilestonesSection({ project }: { project: ProjectData }) {
  const filledMilestones = project.milestoneRows.filter((r) => r.desc.trim());

  return (
    <Card>
      <CardHeader className="border-b border-border px-7 flex-row items-baseline gap-3.5">
        <Badge variant="secondary" className="font-mono text-[10px] font-medium rounded px-2 py-0.5 shrink-0">05</Badge>
        <CardTitle className="text-[15px] font-semibold">Milestones & Disbursements</CardTitle>
      </CardHeader>
      <CardContent className="px-7 py-6">
        {filledMilestones.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-8">No milestones defined.</p>
        ) : (
          <div className="relative pl-8 space-y-6">
            {/* Vertical timeline line */}
            <div className="absolute left-3 top-2 bottom-2 w-px bg-faint" />

            {filledMilestones.map((m, i) => {
              const status = STATUS_STYLES[MILESTONE_STATUS[Math.min(i, 2)]];
              return (
                <div key={m.id} className="relative">
                  <div className={`absolute -left-5 top-1 w-2.5 h-2.5 rounded-full ${status.dot} ring-2 ring-card`} />
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-[10px] text-muted-foreground">M-{String(i + 1).padStart(2, "0")}</span>
                        <Badge className={`${status.badge} text-[9px] font-mono`}>{status.label}</Badge>
                      </div>
                      <p className="text-xs font-semibold text-foreground">{m.desc}</p>
                      {m.method && <p className="text-[11px] text-mid mt-0.5">{m.method}</p>}
                    </div>
                    {m.date && (
                      <span className="text-[11px] text-muted-foreground font-mono shrink-0">
                        {new Date(m.date).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Disbursement table */}
        {project.budgetRows.filter((r) => r.component.trim()).length > 0 && (
          <div className="mt-8">
            <p className="text-xs font-semibold text-foreground mb-3">Budget Breakdown</p>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="border-b border-faint text-muted-foreground font-mono">
                    <th className="text-left py-2 font-medium">Component</th>
                    <th className="text-right py-2 font-medium">Year 1</th>
                    <th className="text-right py-2 font-medium">Year 2</th>
                    <th className="text-right py-2 font-medium">Year 3</th>
                  </tr>
                </thead>
                <tbody>
                  {project.budgetRows.filter((r) => r.component.trim()).map((row) => (
                    <tr key={row.id} className="border-b border-faint/50">
                      <td className="py-2 text-foreground">{row.component}</td>
                      <td className="py-2 text-right font-mono">{row.y1 ? `$${Number(row.y1).toLocaleString()}` : "—"}</td>
                      <td className="py-2 text-right font-mono">{row.y2 ? `$${Number(row.y2).toLocaleString()}` : "—"}</td>
                      <td className="py-2 text-right font-mono">{row.y3 ? `$${Number(row.y3).toLocaleString()}` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
