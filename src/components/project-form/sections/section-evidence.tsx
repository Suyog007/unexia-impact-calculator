"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { SectionCard } from "../section-card";
import { Field } from "../field";
import { InfoBox } from "../info-box";
import { RemoveBtn } from "../remove-btn";
import { AddBtn } from "../add-btn";
import { useProjectStore } from "../project-provider";
import {
  EVIDENCE_TYPE_OPTIONS,
  VSLY_SOURCE_OPTIONS,
  LIFE_TABLE_SOURCE_OPTIONS,
} from "@/lib/constants";

export function SectionEvidence() {
  const data = useProjectStore((s) => s.data);
  const update = useProjectStore((s) => s.update);
  const sel = useProjectStore((s) => s.sel);
  const updateRow = useProjectStore((s) => s.updateRow);
  const removeRow = useProjectStore((s) => s.removeRow);
  const addRow = useProjectStore((s) => s.addRow);

  return (
    <SectionCard id="s4" num="04" title="Evidence for Effectiveness" desc="What is this projection based on?">
      <InfoBox>
        The Oracle will automatically search for and ingest supporting evidence. List any specific sources you want to anchor the model to — these take priority over auto-ingested data.
      </InfoBox>
      <Field label="Overall Evidence Quality">
        <ToggleGroup value={data.evidenceQuality ? [data.evidenceQuality] : []} onValueChange={(v) => update("evidenceQuality", v[0] ?? "")} variant="outline" spacing={2} className="flex-wrap">
          <ToggleGroupItem value="strong">Strong — RCT or meta-analysis</ToggleGroupItem>
          <ToggleGroupItem value="moderate">Moderate — observational studies</ToggleGroupItem>
          <ToggleGroupItem value="limited">Limited — expert consensus</ToggleGroupItem>
        </ToggleGroup>
      </Field>

      <Separator className="my-5" />

      <div className="flex justify-between items-center mb-3">
        <Label className="text-[13px] font-semibold">Evidence Sources</Label>
        <span className="text-[11px] text-muted-foreground">Add key studies, reports, or data sources</span>
      </div>

      <div className="space-y-2.5">
        {data.evidenceRows.map((row) => (
          <div key={row.id} className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_36px] gap-2.5 items-start bg-muted border border-faint rounded-md p-3.5">
            <Field label="Source / Study Title" size="sm">
              <Input placeholder="e.g. WHO MPOWER evidence summary 2023" value={row.title} onChange={(e) => updateRow("evidenceRows", row.id, "title", e.target.value)} />
            </Field>
            <Field label="Type" size="sm">
              <Select value={row.type} onValueChange={(v) => v && updateRow("evidenceRows", row.id, "type", v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EVIDENCE_TYPE_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="URL or DOI" size="sm">
              <Input type="url" placeholder="https://..." value={row.url} onChange={(e) => updateRow("evidenceRows", row.id, "url", e.target.value)} />
            </Field>
            <RemoveBtn onClick={() => removeRow("evidenceRows", row.id)} />
          </div>
        ))}
      </div>
      <AddBtn onClick={() => addRow("evidenceRows")}>+ Add evidence source</AddBtn>

      <Separator className="my-5" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Field label="Disability Weight (d)" hint="0 = full health, 1 = death" note="From GBD 2021 or WHO. Utility weight = 1 - d.">
          <Input type="number" placeholder="e.g. 0.32" step={0.01} min={0} max={1} value={data.disabilityWeight} onChange={(e) => update("disabilityWeight", e.target.value)} />
        </Field>
        <Field label="GBD Cause Name" hint="for Oracle auto-lookup">
          <Input placeholder="e.g. Ischemic heart disease" value={data.gbdCause} onChange={(e) => update("gbdCause", e.target.value)} />
        </Field>
        <Field label="VSLY Source">
          <Select value={data.vslySource} onValueChange={sel("vslySource")}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {VSLY_SOURCE_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Life Table Source">
          <Select value={data.lifeTableSource} onValueChange={sel("lifeTableSource")}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {LIFE_TABLE_SOURCE_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
      </div>
    </SectionCard>
  );
}
