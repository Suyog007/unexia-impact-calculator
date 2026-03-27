"use client";

import { useMemo } from "react";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { SectionCard } from "../section-card";
import { Field } from "../field";
import { useProjectStore } from "../project-provider";
import {
  HORIZON_OPTIONS,
  DISCOUNT_RATE_OPTIONS,
  AGE_WEIGHTING_OPTIONS,
} from "@/lib/constants";

export function SectionTimeline() {
  const data = useProjectStore((s) => s.data);
  const errors = useProjectStore((s) => s.errors);
  const update = useProjectStore((s) => s.update);
  const sel = useProjectStore((s) => s.sel);
  const validateField = useProjectStore((s) => s.validateField);

  const duration = useMemo(() => {
    if (!data.startDate || !data.endDate) return "";
    const s = new Date(data.startDate);
    const e = new Date(data.endDate);
    if (e <= s) return "";
    const months = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24 * 30.4));
    return `${months} months (${(months / 12).toFixed(1)} yrs)`;
  }, [data.startDate, data.endDate]);

  return (
    <SectionCard id="s5" num="05" title="Timeline" desc="Project and model time horizon">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Field label="Project Start Date" required error={errors.startDate}>
          <Input type="date" value={data.startDate} onChange={(e) => update("startDate", e.target.value)} onBlur={() => validateField("startDate")} />
        </Field>
        <Field label="Project End Date" required error={errors.endDate}>
          <Input type="date" value={data.endDate} onChange={(e) => update("endDate", e.target.value)} onBlur={() => validateField("endDate")} />
        </Field>
        <Field label="Project Duration" hint="auto-calculated">
          <Input readOnly placeholder="Will calculate..." value={duration} className="bg-muted text-muted-foreground" />
        </Field>
        <Field label="Model Horizon" required note="Standard is 100 years to capture lifetime effects.">
          <Select value={data.horizon} onValueChange={sel("horizon")}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {HORIZON_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Discount Rate">
          <Select value={data.discountRate} onValueChange={sel("discountRate")}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {DISCOUNT_RATE_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Age Weighting">
          <Select value={data.ageWeighting} onValueChange={sel("ageWeighting")}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {AGE_WEIGHTING_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
      </div>
    </SectionCard>
  );
}
