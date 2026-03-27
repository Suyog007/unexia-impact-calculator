import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProjectData } from "@/lib/types";
import { getLabel, EVIDENCE_TYPE_OPTIONS } from "@/lib/constants";

const QUALITY_STYLES: Record<string, { border: string; badge: string; label: string }> = {
  strong: { border: "border-t-green", badge: "bg-green-bg text-green", label: "High" },
  moderate: { border: "border-t-amber", badge: "bg-amber-bg text-[#92400E]", label: "Medium" },
  limited: { border: "border-t-light", badge: "bg-faint text-mid", label: "Low" },
};

export function EvidenceSection({ project }: { project: ProjectData }) {
  const quality = QUALITY_STYLES[project.evidenceQuality] ?? QUALITY_STYLES.limited;
  const filledRows = project.evidenceRows.filter((r) => r.title.trim());

  return (
    <Card>
      <CardHeader className="border-b border-border px-7 flex-row items-baseline gap-3.5">
        <Badge variant="secondary" className="font-mono text-[10px] font-medium rounded px-2 py-0.5 shrink-0">03</Badge>
        <CardTitle className="text-[15px] font-semibold">Evidence Library</CardTitle>
      </CardHeader>
      <CardContent className="px-7 py-6">
        {filledRows.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-8">No evidence sources provided.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filledRows.map((row) => (
              <Card key={row.id} className={`border-t-3 ${quality.border}`}>
                <CardContent className="py-4 px-4 space-y-2">
                  <p className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                    {getLabel(EVIDENCE_TYPE_OPTIONS as unknown as Array<{value:string;label:string}>, row.type)}
                  </p>
                  <p className="text-xs font-semibold text-foreground leading-snug">{row.title}</p>
                  {row.url && (
                    <a
                      href={row.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-primary underline truncate block"
                    >
                      {row.url}
                    </a>
                  )}
                  <Badge className={`${quality.badge} text-[9px] font-mono`}>{quality.label}</Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <div className="mt-5 flex items-center gap-6 text-[10px] text-muted-foreground font-mono">
          <span>Total: {filledRows.length}</span>
          <span>Quality: {quality.label}</span>
        </div>
      </CardContent>
    </Card>
  );
}
