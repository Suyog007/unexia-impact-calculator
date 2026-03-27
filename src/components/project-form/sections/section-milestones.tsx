"use client";

import { Input } from "@/components/ui/input";
import { SectionCard } from "../section-card";
import { Field } from "../field";
import { InfoBox } from "../info-box";
import { RemoveBtn } from "../remove-btn";
import { AddBtn } from "../add-btn";
import { useProjectStore } from "../project-provider";

export function SectionMilestones() {
  const data = useProjectStore((s) => s.data);
  const updateRow = useProjectStore((s) => s.updateRow);
  const removeRow = useProjectStore((s) => s.removeRow);
  const addRow = useProjectStore((s) => s.addRow);

  return (
    <SectionCard id="s7" num="07" title="Milestones & Disbursement Triggers" desc="What must happen, and when?">
      <InfoBox variant="amber">
        Milestones do two things: they unlock disbursement tranches, and they activate parameter rules in the model. When a milestone is verified, the Oracle updates the impact projection automatically.
      </InfoBox>
      <div className="space-y-2.5">
        {data.milestoneRows.map((row) => (
          <div key={row.id} className="grid grid-cols-1 md:grid-cols-[1fr_140px_200px_36px] gap-2.5 items-start bg-muted border border-faint rounded-md p-3.5">
            <Field label="Milestone Description" size="sm"><Input placeholder="e.g. Excise tax regulation gazetted" value={row.desc} onChange={(e) => updateRow("milestoneRows", row.id, "desc", e.target.value)} /></Field>
            <Field label="Target Date" size="sm"><Input type="date" value={row.date} onChange={(e) => updateRow("milestoneRows", row.id, "date", e.target.value)} /></Field>
            <Field label="Verification Method" size="sm"><Input placeholder="e.g. Official Gazette + price survey" value={row.method} onChange={(e) => updateRow("milestoneRows", row.id, "method", e.target.value)} /></Field>
            <RemoveBtn onClick={() => removeRow("milestoneRows", row.id)} />
          </div>
        ))}
      </div>
      <AddBtn onClick={() => addRow("milestoneRows")}>+ Add milestone</AddBtn>
    </SectionCard>
  );
}
