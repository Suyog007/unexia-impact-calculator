"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { SectionCard } from "../section-card";
import { Field } from "../field";
import { RemoveBtn } from "../remove-btn";
import { AddBtn } from "../add-btn";
import { useProjectStore } from "../project-provider";
import { CURRENCY_OPTIONS } from "@/lib/constants";

export function SectionBudget() {
  const data = useProjectStore((s) => s.data);
  const update = useProjectStore((s) => s.update);
  const sel = useProjectStore((s) => s.sel);
  const updateRow = useProjectStore((s) => s.updateRow);
  const removeRow = useProjectStore((s) => s.removeRow);
  const addRow = useProjectStore((s) => s.addRow);

  return (
    <SectionCard id="s6" num="06" title="Budget" desc="Financing and cost breakdown">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-5">
        <Field label="Total Project Budget" required>
          <Input type="number" placeholder="e.g. 1500000" value={data.totalBudget} onChange={(e) => update("totalBudget", e.target.value)} />
        </Field>
        <Field label="Currency">
          <Select value={data.currency} onValueChange={sel("currency")}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {CURRENCY_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="H4LF Grant Amount">
          <Input type="number" placeholder="e.g. 1500000" value={data.grantAmount} onChange={(e) => update("grantAmount", e.target.value)} />
        </Field>
      </div>
      <Label className="text-[13px] font-semibold mb-3 block">Budget Breakdown</Label>
      <div className="space-y-2.5">
        {data.budgetRows.map((row) => (
          <div key={row.id} className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_1fr_36px] gap-2.5 items-start bg-muted border border-faint rounded-md p-3.5">
            <Field label="Component" size="sm"><Input placeholder="e.g. Technical assistance" value={row.component} onChange={(e) => updateRow("budgetRows", row.id, "component", e.target.value)} /></Field>
            <Field label="Year 1 (USD)" size="sm"><Input type="number" placeholder="0" value={row.y1} onChange={(e) => updateRow("budgetRows", row.id, "y1", e.target.value)} /></Field>
            <Field label="Year 2 (USD)" size="sm"><Input type="number" placeholder="0" value={row.y2} onChange={(e) => updateRow("budgetRows", row.id, "y2", e.target.value)} /></Field>
            <Field label="Year 3 (USD)" size="sm"><Input type="number" placeholder="0" value={row.y3} onChange={(e) => updateRow("budgetRows", row.id, "y3", e.target.value)} /></Field>
            <RemoveBtn onClick={() => removeRow("budgetRows", row.id)} />
          </div>
        ))}
      </div>
      <AddBtn onClick={() => addRow("budgetRows")}>+ Add budget line</AddBtn>
    </SectionCard>
  );
}
