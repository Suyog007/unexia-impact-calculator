"use client";

import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { SectionCard } from "../section-card";
import { Field } from "../field";
import { InfoBox } from "../info-box";
import { ModelRow } from "../model-row";
import { useProjectStore } from "../project-provider";

export function SectionModelPreview() {
  const data = useProjectStore((s) => s.data);
  const update = useProjectStore((s) => s.update);

  const prevEffect = data.effectSize
    ? `\u00d7 ${(1 - parseFloat(data.effectSize) / 100).toFixed(3)} (\u2212${data.effectSize}%)`
    : null;
  const prevUw = data.disabilityWeight
    ? (1 - parseFloat(data.disabilityWeight)).toFixed(2)
    : null;

  return (
    <SectionCard id="s8" num="08" title="Model Parameter Preview" desc="Live view of what feeds the engine">
      <InfoBox>
        This preview updates as you fill in the form. The Oracle will refine these values using evidence from Section 04. You can override any value here before submitting.
      </InfoBox>
      <div className="bg-ink rounded-lg px-5 py-4 mt-1">
        <div className="font-mono text-[9px] text-white/30 tracking-widest uppercase mb-2.5">
          ParameterCube — Live Preview
        </div>
        <ModelRow label="project_name" value={data.projectName || null} />
        <ModelRow label="country" value={data.country || null} />
        <ModelRow label="health_area" value={data.healthArea || null} />
        <ModelRow label="population_size" value={data.popSize ? Number(data.popSize).toLocaleString() : null} />
        <ModelRow label="age_range" value={data.ageMin && data.ageMax ? `${data.ageMin}\u2013${data.ageMax}` : null} />
        <ModelRow label="baseline_prevalence" value={data.prevalence ? `${data.prevalence}%` : null} />
        <ModelRow label="intervention_type" value={data.interventionType || null} />
        <ModelRow label="primary_parameter_changed" value={data.paramChanged || null} />
        <ModelRow label="effect_size_multiplier" value={prevEffect} />
        <ModelRow label="effect_onset_year" value={data.effectOnset ? `Year ${data.effectOnset}` : null} />
        <ModelRow label="effect_duration" value={data.effectDuration || null} />
        <ModelRow label="disability_weight" value={data.disabilityWeight || null} />
        <ModelRow label="utility_weight (1-d)" value={prevUw} />
        <ModelRow label="total_budget_usd" value={data.totalBudget ? `USD ${Number(data.totalBudget).toLocaleString()}` : null} />
        <ModelRow label="horizon_years" value={`${data.horizon} years`} />
        <ModelRow label="project_start" value={data.startDate || null} />
        <div className="flex justify-between font-mono text-[11px] py-1.5">
          <span className="text-white/40">status</span>
          <span className="text-emerald-light">ready_for_ingestion</span>
        </div>
      </div>

      <Separator className="my-5" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Field label="Additional Model Notes">
          <Textarea placeholder="Any additional context for the model — e.g. known data limitations, local factors, planned sensitivity cases." rows={4} value={data.modelNotes} onChange={(e) => update("modelNotes", e.target.value)} />
        </Field>
        <Field label="Oracle Open Data Sources to Monitor" hint="optional">
          <Textarea placeholder="List any specific data sources you want the Oracle to watch — e.g. national statistics office URL, WHO GHO indicator." rows={4} value={data.oracleDataSources} onChange={(e) => update("oracleDataSources", e.target.value)} />
        </Field>
      </div>
    </SectionCard>
  );
}
