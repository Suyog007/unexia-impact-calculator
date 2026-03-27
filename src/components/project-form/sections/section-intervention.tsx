"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { SectionCard } from "../section-card";
import { Field } from "../field";
import { useProjectStore } from "../project-provider";
import {
  INTERVENTION_TYPE_OPTIONS,
  WHO_CLASS_OPTIONS,
  PARAM_CHANGED_OPTIONS,
  EFFECT_DURATION_OPTIONS,
} from "@/lib/constants";

export function SectionIntervention() {
  const data = useProjectStore((s) => s.data);
  const errors = useProjectStore((s) => s.errors);
  const update = useProjectStore((s) => s.update);
  const sel = useProjectStore((s) => s.sel);
  const validateField = useProjectStore((s) => s.validateField);

  return (
    <SectionCard id="s3" num="03" title="Intervention Design" desc="What are you doing and how?">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Field label="Intervention Type" required error={errors.interventionType}>
          <Select value={data.interventionType} onValueChange={sel("interventionType")}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Select..." /></SelectTrigger>
            <SelectContent>
              {INTERVENTION_TYPE_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="WHO Classification">
          <Select value={data.whoClass} onValueChange={sel("whoClass")}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Select..." /></SelectTrigger>
            <SelectContent>
              {WHO_CLASS_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field className="md:col-span-2" label="Interventions Planned" required>
          <Textarea placeholder={"List each intervention component. e.g:\n1. Raise cigarette excise tax to \u226575% of retail price\n2. Implement plain packaging legislation\n3. Launch national quit line and mCessation service"} rows={5} value={data.interventions} onChange={(e) => update("interventions", e.target.value)} />
        </Field>
        <Field className="md:col-span-2" label="Expected Mechanism of Action">
          <Textarea placeholder="How does this intervention change health outcomes?" rows={3} value={data.mechanism} onChange={(e) => update("mechanism", e.target.value)} />
        </Field>
        <Field label="Primary Parameter Changed" required error={errors.paramChanged}>
          <Select value={data.paramChanged} onValueChange={sel("paramChanged")}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Select..." /></SelectTrigger>
            <SelectContent>
              {PARAM_CHANGED_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Estimated Effect Size" hint="% change from baseline" note="e.g. 10 = 10% reduction in incidence. From evidence (Section 04)." error={errors.effectSize}>
          <Input type="number" placeholder="e.g. 10" step={0.5} value={data.effectSize} onChange={(e) => update("effectSize", e.target.value)} onBlur={() => validateField("effectSize")} />
        </Field>
        <Field label="Effect Onset" hint="years after project start">
          <Input type="number" placeholder="e.g. 2" min={0} max={10} value={data.effectOnset} onChange={(e) => update("effectOnset", e.target.value)} />
        </Field>
        <Field label="Effect Duration">
          <Select value={data.effectDuration} onValueChange={sel("effectDuration")}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Select..." /></SelectTrigger>
            <SelectContent>
              {EFFECT_DURATION_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
      </div>
    </SectionCard>
  );
}
