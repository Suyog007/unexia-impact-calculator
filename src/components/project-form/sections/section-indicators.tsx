"use client";

import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { SectionCard } from "../section-card";
import { Field } from "../field";
import { RemoveBtn } from "../remove-btn";
import { AddBtn } from "../add-btn";
import { useProjectStore } from "../project-provider";
import { INDICATOR_LEVEL_OPTIONS } from "@/lib/constants";

export function SectionIndicators() {
  const data = useProjectStore((s) => s.data);
  const update = useProjectStore((s) => s.update);
  const updateRow = useProjectStore((s) => s.updateRow);
  const removeRow = useProjectStore((s) => s.removeRow);
  const addRow = useProjectStore((s) => s.addRow);

  return (
    <SectionCard id="s9" num="09" title="Indicators & MRV" desc="How will progress be measured?">
      <div className="space-y-2.5">
        {data.indicatorRows.map((row) => (
          <div key={row.id} className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_1fr_36px] gap-2.5 items-start bg-muted border border-faint rounded-md p-3.5">
            <Field label="Indicator Name" size="sm"><Input placeholder="e.g. Adult smoking prevalence (%)" value={row.name} onChange={(e) => updateRow("indicatorRows", row.id, "name", e.target.value)} /></Field>
            <Field label="Level" size="sm">
              <Select value={row.level} onValueChange={(v) => v && updateRow("indicatorRows", row.id, "level", v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {INDICATOR_LEVEL_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Baseline Value" size="sm"><Input placeholder="e.g. 27.3%" value={row.baseline} onChange={(e) => updateRow("indicatorRows", row.id, "baseline", e.target.value)} /></Field>
            <Field label="Target Value" size="sm"><Input placeholder="e.g. 22%" value={row.target} onChange={(e) => updateRow("indicatorRows", row.id, "target", e.target.value)} /></Field>
            <RemoveBtn onClick={() => removeRow("indicatorRows", row.id)} />
          </div>
        ))}
      </div>
      <AddBtn onClick={() => addRow("indicatorRows")}>+ Add indicator</AddBtn>

      <Separator className="my-5" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Field label="Reporting Frequency">
          <ToggleGroup value={data.reportingFreq ? [data.reportingFreq] : []} onValueChange={(v) => update("reportingFreq", v[0] ?? "")} variant="outline" spacing={2} className="flex-wrap">
            <ToggleGroupItem value="monthly">Monthly</ToggleGroupItem>
            <ToggleGroupItem value="quarterly">Quarterly</ToggleGroupItem>
            <ToggleGroupItem value="biannual">Bi-annual</ToggleGroupItem>
            <ToggleGroupItem value="annual">Annual</ToggleGroupItem>
          </ToggleGroup>
        </Field>
        <Field label="Independent Verifier">
          <Input placeholder="e.g. WHO Country Office / Third-party auditor" value={data.verifier} onChange={(e) => update("verifier", e.target.value)} />
        </Field>
      </div>
    </SectionCard>
  );
}
