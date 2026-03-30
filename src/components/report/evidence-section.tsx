import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProjectData } from "@/lib/types";
import type { SimulationResult } from "@/app/actions/simulation";

function getConfidenceBadgeColor(confidence: string): string {
  switch (confidence.toLowerCase()) {
    case "high":
      return "bg-green text-white border-green";
    case "medium":
      return "bg-yellow text-ink border-yellow";
    case "low":
      return "bg-red/20 text-red border-red";
    default:
      return "bg-muted text-foreground border-border";
  }
}

function getConfidenceDescription(confidence: string): string {
  switch (confidence.toLowerCase()) {
    case "high":
      return "Strong evidence from multiple high-quality systematic reviews, meta-analyses, or authoritative sources (e.g., WHO, Cochrane). Intervention effectiveness is well-established.";
    case "medium":
      return "Moderate evidence from peer-reviewed studies or reports from recognized institutions. Some uncertainty remains, but the intervention shows consistent effects.";
    case "low":
      return "Limited evidence available. Efficacy estimates are based on preliminary studies, expert opinion, or extrapolation from similar interventions.";
    default:
      return "Confidence level not assessed.";
  }
}

export function EvidenceSection({
  project,
  simulation
}: {
  project: ProjectData;
  simulation?: SimulationResult | null;
}) {
  const evidenceSummary = simulation?.evidence_summary;
  const evidenceSources = simulation?.evidence_sources;
  const evidenceQuality = project.evidenceQuality || "medium";

  // Extract confidence from evidence sources if available
  const aiConfidence = evidenceSources && evidenceSources.length > 0
    ? evidenceSources[0].confidence
    : null;

  return (
    <Card>
      <CardHeader className="border-b border-border px-7 flex-row items-baseline gap-3.5">
        <Badge variant="secondary" className="font-mono text-[10px] font-medium rounded px-2 py-0.5 shrink-0">04</Badge>
        <CardTitle className="text-[15px] font-semibold">Evidence Base & Confidence Assessment</CardTitle>
      </CardHeader>
      <CardContent className="px-7 py-6 space-y-5">
        {/* Confidence Level Headline */}
        {aiConfidence && (
          <div className="bg-ink text-white rounded-lg px-6 py-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-white/40 mb-2">
                  Intervention Evidence Confidence
                </p>
                <Badge className={`${getConfidenceBadgeColor(aiConfidence)} text-lg px-4 py-1.5 font-bold`}>
                  {aiConfidence.toUpperCase()}
                </Badge>
              </div>
              <div className="text-6xl opacity-20">
                {aiConfidence.toLowerCase() === "high" ? "✓" : aiConfidence.toLowerCase() === "medium" ? "~" : "?"}
              </div>
            </div>
            <p className="text-[11px] text-white/70 leading-relaxed">
              {getConfidenceDescription(aiConfidence)}
            </p>
          </div>
        )}

        {/* AI Evidence Summary */}
        {evidenceSummary ? (
          <div className="bg-muted rounded-lg px-5 py-4 border border-faint">
            <p className="text-xs font-semibold text-foreground mb-3 flex items-center gap-2">
              <span>🤖</span>
              <span>AI Evidence Analysis</span>
              {aiConfidence && (
                <Badge variant="outline" className={`ml-auto ${getConfidenceBadgeColor(aiConfidence)} text-[9px]`}>
                  {aiConfidence.toUpperCase()} CONFIDENCE
                </Badge>
              )}
            </p>
            <p className="text-[11px] text-mid leading-relaxed">
              {evidenceSummary}
            </p>
          </div>
        ) : (
          <div className="bg-muted rounded-lg px-5 py-4 border border-faint text-center">
            <p className="text-xs text-muted-foreground">Run impact model with AI evidence search to see confidence assessment</p>
          </div>
        )}

        {/* Evidence Sources with Confidence Breakdown */}
        {evidenceSources && evidenceSources.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-foreground">Evidence Sources:</p>
            <div className="space-y-2">
              {evidenceSources.map((src, i) => (
                <div key={i} className="bg-secondary/50 rounded-md px-4 py-3 border border-border/50">
                  <div className="flex items-start justify-between gap-3 mb-1">
                    <p className="text-[11px] font-medium text-foreground">{src.source}</p>
                    <Badge variant="outline" className={`${getConfidenceBadgeColor(src.confidence)} text-[9px] shrink-0`}>
                      {src.confidence}
                    </Badge>
                  </div>
                  <p className="text-[10px] text-muted-foreground mb-1">{src.finding}</p>
                  <p className="text-[10px] text-mid font-mono">
                    Efficacy contribution: {(src.efficacy_estimate * 100).toFixed(1)}%
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Project Evidence Quality */}
        <div className="flex items-center gap-3 pt-2 border-t border-border/40">
          <p className="text-xs text-muted-foreground">Project Evidence Quality:</p>
          <Badge
            variant={evidenceQuality === "high" ? "default" : evidenceQuality === "medium" ? "secondary" : "outline"}
            className="font-mono text-[10px]"
          >
            {evidenceQuality.toUpperCase()}
          </Badge>
        </div>

        {/* Manual Evidence Rows */}
        {project.evidenceRows && project.evidenceRows.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-foreground">Additional Supporting Evidence:</p>
            <div className="space-y-2">
              {project.evidenceRows.map((row, i) => (
                <div key={i} className="bg-secondary/50 rounded-md px-4 py-3 border border-border/50">
                  <p className="text-[11px] font-medium text-foreground mb-1">{row.source || "Evidence source"}</p>
                  <p className="text-[10px] text-muted-foreground">{row.finding || "No details provided"}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* GBD Cause */}
        {project.gbdCause && (
          <div className="bg-secondary border border-primary/10 rounded-md px-4 py-3">
            <p className="text-xs font-semibold text-foreground mb-1">GBD Classification:</p>
            <p className="text-[11px] text-mid">{project.gbdCause}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
