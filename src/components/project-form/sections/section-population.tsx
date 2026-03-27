"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { SectionCard } from "../section-card";
import { Field } from "../field";
import { InfoBox } from "../info-box";
import { useProjectStore } from "../project-provider";
import { SEX_DISAGG_OPTIONS } from "@/lib/constants";

export function SectionPopulation() {
  const data = useProjectStore((s) => s.data);
  const errors = useProjectStore((s) => s.errors);
  const update = useProjectStore((s) => s.update);
  const sel = useProjectStore((s) => s.sel);
  const validateField = useProjectStore((s) => s.validateField);

  const coverage =
    data.popSize && data.popReached && Number(data.popSize) > 0
      ? ((Number(data.popReached) / Number(data.popSize)) * 100).toFixed(1) + "%"
      : "";

  return (
    <SectionCard id="s2" num="02" title="Target Population" desc="Who is this intervention for?">
      <InfoBox>
        These fields define the population model. The engine simulates 100 age cohorts (ages 0-99) — your inputs tell it where to focus and what baseline health state to assume.
      </InfoBox>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Field label="Total Target Population" required hint="number of people" note="Total population in the geographic area targeted" error={errors.popSize}>
          <Input type="number" placeholder="e.g. 1800000" value={data.popSize} onChange={(e) => update("popSize", e.target.value)} onBlur={() => validateField("popSize")} />
        </Field>
        <Field label="People Directly Reached" required note="Estimated number receiving the intervention" error={errors.popReached}>
          <Input type="number" placeholder="e.g. 450000" value={data.popReached} onChange={(e) => update("popReached", e.target.value)} onBlur={() => validateField("popReached")} />
        </Field>
        <Field label="Intervention Coverage" hint="auto-calculated">
          <Input placeholder="Will calculate..." readOnly value={coverage} className="bg-muted text-muted-foreground" />
        </Field>
        <Field label="Age Range — From" required error={errors.ageMin}>
          <Input type="number" placeholder="e.g. 25" min={0} max={99} value={data.ageMin} onChange={(e) => update("ageMin", e.target.value)} onBlur={() => validateField("ageMin")} />
        </Field>
        <Field label="Age Range — To" required error={errors.ageMax}>
          <Input type="number" placeholder="e.g. 64" min={0} max={99} value={data.ageMax} onChange={(e) => update("ageMax", e.target.value)} onBlur={() => validateField("ageMax")} />
        </Field>
        <Field label="Sex Disaggregation">
          <Select value={data.sexDisag} onValueChange={sel("sexDisag")}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {SEX_DISAGG_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Baseline Disease Prevalence" required hint="% of target pop" note="% of target age band with the condition or risk factor at baseline" error={errors.prevalence}>
          <Input type="number" placeholder="e.g. 27.3" step={0.1} min={0} max={100} value={data.prevalence} onChange={(e) => update("prevalence", e.target.value)} onBlur={() => validateField("prevalence")} />
        </Field>
        <Field label="Prevalence Data Source">
          <Input placeholder="e.g. WHO STEPs Survey 2023" value={data.prevSource} onChange={(e) => update("prevSource", e.target.value)} />
        </Field>
        <Field label="Prevalence Year">
          <Input type="number" placeholder="e.g. 2023" min={2000} max={2030} value={data.prevYear} onChange={(e) => update("prevYear", e.target.value)} />
        </Field>
        <Field className="md:col-span-3" label="Population Description">
          <Textarea placeholder="Briefly describe the target group — any relevant demographic, socioeconomic, or geographic characteristics." rows={3} value={data.popDesc} onChange={(e) => update("popDesc", e.target.value)} />
        </Field>
      </div>
    </SectionCard>
  );
}
