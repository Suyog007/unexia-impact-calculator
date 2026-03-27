import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ModelRow } from "@/components/project-form/model-row";
import type { ProjectData } from "@/lib/types";

export function ParametersSection({ project }: { project: ProjectData }) {
  const prevEffect = project.effectSize
    ? `\u00d7 ${(1 - parseFloat(project.effectSize) / 100).toFixed(3)} (\u2212${project.effectSize}%)`
    : null;
  const prevUw = project.disabilityWeight
    ? (1 - parseFloat(project.disabilityWeight)).toFixed(2)
    : null;
  const coverage = project.popSize && project.popReached && Number(project.popSize) > 0
    ? ((Number(project.popReached) / Number(project.popSize)) * 100).toFixed(1) + "%"
    : null;

  return (
    <Card>
      <CardHeader className="border-b border-border px-7 flex-row items-baseline gap-3.5">
        <Badge variant="secondary" className="font-mono text-[10px] font-medium rounded px-2 py-0.5 shrink-0">04</Badge>
        <CardTitle className="text-[15px] font-semibold">Model Parameters</CardTitle>
      </CardHeader>
      <CardContent className="px-7 py-6">
        <div className="bg-ink rounded-lg px-5 py-4">
          <div className="font-mono text-[9px] text-white/30 tracking-widest uppercase mb-2.5">
            ParameterCube — Final
          </div>
          <ModelRow label="project_name" value={project.projectName || null} />
          <ModelRow label="country" value={project.country || null} />
          <ModelRow label="health_area" value={project.healthArea || null} />
          <ModelRow label="population_size" value={project.popSize ? Number(project.popSize).toLocaleString() : null} />
          <ModelRow label="coverage" value={coverage} />
          <ModelRow label="age_range" value={project.ageMin && project.ageMax ? `${project.ageMin}\u2013${project.ageMax}` : null} />
          <ModelRow label="baseline_prevalence" value={project.prevalence ? `${project.prevalence}%` : null} />
          <ModelRow label="intervention_type" value={project.interventionType || null} />
          <ModelRow label="primary_parameter_changed" value={project.paramChanged || null} />
          <ModelRow label="effect_size_multiplier" value={prevEffect} />
          <ModelRow label="effect_onset_year" value={project.effectOnset ? `Year ${project.effectOnset}` : null} />
          <ModelRow label="effect_duration" value={project.effectDuration || null} />
          <ModelRow label="disability_weight" value={project.disabilityWeight || null} />
          <ModelRow label="utility_weight (1-d)" value={prevUw} />
          <ModelRow label="vsly_source" value={project.vslySource || null} />
          <ModelRow label="life_table_source" value={project.lifeTableSource || null} />
          <ModelRow label="total_budget_usd" value={project.totalBudget ? `USD ${Number(project.totalBudget).toLocaleString()}` : null} />
          <ModelRow label="horizon_years" value={`${project.horizon} years`} />
          <ModelRow label="discount_rate" value={`${project.discountRate}%`} />
          <ModelRow label="age_weighting" value={project.ageWeighting || null} />
          <ModelRow label="project_start" value={project.startDate || null} />
          <ModelRow label="project_end" value={project.endDate || null} />
          <div className="flex justify-between font-mono text-[11px] py-1.5">
            <span className="text-white/40">status</span>
            <span className="text-emerald-light">model_complete</span>
          </div>
        </div>

        {project.modelNotes && (
          <div className="mt-5 bg-muted rounded-md p-4">
            <p className="text-[10px] font-semibold text-foreground mb-1">Model Notes</p>
            <p className="text-[11px] text-mid leading-relaxed whitespace-pre-line">{project.modelNotes}</p>
          </div>
        )}

        <div className="mt-5 grid grid-cols-3 gap-4 text-[10px] text-muted-foreground font-mono">
          <div>
            <p className="text-foreground font-medium mb-0.5">Sensitivity: Top Parameters</p>
            <p>1. Incidence multiplier</p>
            <p>2. Effect onset year</p>
            <p>3. Coverage rate</p>
          </div>
          <div>
            <p className="text-foreground font-medium mb-0.5">Impact Range (90% CI)</p>
            <p>Low: 9,100 HLY</p>
            <p>Central: 14,250 HLY</p>
            <p>High: 21,400 HLY</p>
          </div>
          <div>
            <p className="text-foreground font-medium mb-0.5">Model Version</p>
            <p>Engine v1.0.0</p>
            <p>States: 2 (H, Xi, Dead)</p>
            <p>Solver: Matrix exponential</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
