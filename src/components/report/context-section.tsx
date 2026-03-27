import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProjectData } from "@/lib/types";
import { getGroupedLabel, getLabel, HEALTH_AREA_GROUPS, INTERVENTION_TYPE_OPTIONS, PARAM_CHANGED_OPTIONS } from "@/lib/constants";

function TocStep({ label, color }: { label: string; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`w-2.5 h-2.5 rounded-full ${color}`} />
      <span className="text-xs text-foreground">{label}</span>
    </div>
  );
}

export function ContextSection({ project }: { project: ProjectData }) {
  const healthLabel = project.healthArea ? getGroupedLabel(HEALTH_AREA_GROUPS, project.healthArea) : "—";
  const interventionLabel = project.interventionType ? getLabel(INTERVENTION_TYPE_OPTIONS as unknown as Array<{value:string;label:string}>, project.interventionType) : "—";
  const paramLabel = project.paramChanged ? getLabel(PARAM_CHANGED_OPTIONS as unknown as Array<{value:string;label:string}>, project.paramChanged) : "—";

  return (
    <Card>
      <CardHeader className="border-b border-border px-7 flex-row items-baseline gap-3.5">
        <Badge variant="secondary" className="font-mono text-[10px] font-medium rounded px-2 py-0.5 shrink-0">01</Badge>
        <CardTitle className="text-[15px] font-semibold">Project Context</CardTitle>
      </CardHeader>
      <CardContent className="px-7 py-6 space-y-6">
        {/* Oracle banner */}
        <div className="bg-ink rounded-lg border-l-3 border-l-primary px-5 py-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-primary font-mono text-xs">&#x25CE; Oracle Assessment</span>
          </div>
          <p className="text-[11px] text-white/50 leading-relaxed">
            Country burden data verified against WHO GHO &middot; Life tables sourced from UN WPP 2024 &middot;
            Evidence base scored and anchored. Model parameters ready for projection.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Narrative */}
          <div>
            <h3 className="text-xs font-semibold text-foreground mb-3">Country & Disease Burden</h3>
            <p className="text-xs text-mid leading-relaxed">
              {project.description || "No project description provided."}
            </p>
            {project.popDesc && (
              <>
                <h3 className="text-xs font-semibold text-foreground mt-5 mb-2">Target Population</h3>
                <p className="text-xs text-mid leading-relaxed">{project.popDesc}</p>
              </>
            )}
          </div>

          {/* Theory of Change */}
          <div>
            <h3 className="text-xs font-semibold text-foreground mb-4">Theory of Change</h3>
            <div className="bg-muted rounded-lg p-5 space-y-3">
              <TocStep label={interventionLabel} color="bg-accent-blue/30" />
              <div className="ml-1 border-l-2 border-dashed border-faint h-3" />
              <TocStep label={paramLabel} color="bg-accent-blue/50" />
              <div className="ml-1 border-l-2 border-dashed border-faint h-3" />
              <TocStep label={healthLabel} color="bg-accent-blue/70" />
              <div className="ml-1 border-l-2 border-dashed border-faint h-3" />
              <TocStep label="Healthy Life Years Gained" color="bg-primary" />
            </div>

            {project.mechanism && (
              <div className="mt-4 bg-secondary rounded-md p-3.5 border border-primary/10">
                <p className="text-[10px] font-semibold text-secondary-foreground mb-1">Mechanism of Action</p>
                <p className="text-[11px] text-mid leading-relaxed">{project.mechanism}</p>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
