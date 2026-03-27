"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SectionCard } from "../section-card";
import { Field } from "../field";
import { useProjectStore } from "../project-provider";
import {
  FUNDER_OPTIONS,
  LEAD_AGENCY_OPTIONS,
  HEALTH_AREA_GROUPS,
  IMPL_TIER_OPTIONS,
} from "@/lib/constants";

export function SectionIdentity() {
  const data = useProjectStore((s) => s.data);
  const errors = useProjectStore((s) => s.errors);
  const update = useProjectStore((s) => s.update);
  const sel = useProjectStore((s) => s.sel);
  const validateField = useProjectStore((s) => s.validateField);

  return (
    <SectionCard id="s1" num="01" title="Project Identity" desc="Basic identification and classification">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Field className="md:col-span-2" label="Project Name" required error={errors.projectName}>
          <Input
            placeholder="e.g. MPOWER Tobacco Control — Georgia 2026"
            value={data.projectName}
            onChange={(e) => update("projectName", e.target.value)}
            onBlur={() => validateField("projectName")}
          />
        </Field>
        <Field label="Project ID" hint="auto-generated or custom">
          <Input placeholder="H4L-[COUNTRY]-[NUMBER]" value={data.projectId} onChange={(e) => update("projectId", e.target.value)} />
        </Field>
        <Field label="Implementing Organisation" required>
          <Input placeholder="e.g. WHO Country Office Georgia" value={data.org} onChange={(e) => update("org", e.target.value)} />
        </Field>
        <Field label="Country" required error={errors.country}>
          <Input
            placeholder="e.g. Georgia"
            value={data.country}
            onChange={(e) => update("country", e.target.value)}
            onBlur={() => validateField("country")}
          />
        </Field>
        <Field label="Region / Sub-national Area">
          <Input placeholder="e.g. National / Tbilisi region" value={data.region} onChange={(e) => update("region", e.target.value)} />
        </Field>
        <Field label="Fund / Funder" required>
          <Select value={data.funder} onValueChange={sel("funder")}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Select funder..." /></SelectTrigger>
            <SelectContent>
              {FUNDER_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="UN Lead Agency">
          <Select value={data.leadAgency} onValueChange={sel("leadAgency")}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Select..." /></SelectTrigger>
            <SelectContent>
              {LEAD_AGENCY_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field className="md:col-span-2" label="Project Description" required>
          <Textarea placeholder="Briefly describe what this project does, why it matters, and what change it is intended to create. 3-5 sentences." rows={4} value={data.description} onChange={(e) => update("description", e.target.value)} />
        </Field>
        <Field label="NCD / Health Area" required>
          <Select value={data.healthArea} onValueChange={sel("healthArea")}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Select health area..." /></SelectTrigger>
            <SelectContent>
              {HEALTH_AREA_GROUPS.map((group) => (
                <SelectGroup key={group.label}>
                  <SelectLabel>{group.label}</SelectLabel>
                  {group.items.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Implementation Tier">
          <Select value={data.implTier} onValueChange={sel("implTier")}>
            <SelectTrigger className="w-full"><SelectValue placeholder="Select..." /></SelectTrigger>
            <SelectContent>
              {IMPL_TIER_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
      </div>
    </SectionCard>
  );
}
