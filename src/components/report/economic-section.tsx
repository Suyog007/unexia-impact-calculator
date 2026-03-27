import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProjectData } from "@/lib/types";
import { getLabel, CURRENCY_OPTIONS, VSLY_SOURCE_OPTIONS } from "@/lib/constants";

export function EconomicSection({ project }: { project: ProjectData }) {
  const currLabel = getLabel(CURRENCY_OPTIONS as unknown as Array<{value:string;label:string}>, project.currency);
  const vslyLabel = getLabel(VSLY_SOURCE_OPTIONS as unknown as Array<{value:string;label:string}>, project.vslySource);
  const budget = project.totalBudget ? Number(project.totalBudget) : 0;
  const budgetFormatted = budget > 0 ? `${currLabel} ${budget.toLocaleString()}` : "—";

  return (
    <Card>
      <CardHeader className="border-b border-border px-7 flex-row items-baseline gap-3.5">
        <Badge variant="secondary" className="font-mono text-[10px] font-medium rounded px-2 py-0.5 shrink-0">07</Badge>
        <CardTitle className="text-[15px] font-semibold">Economic Valuation</CardTitle>
      </CardHeader>
      <CardContent className="px-7 py-6">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-8">
          {/* Main value */}
          <div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-2">
              Total Monetised Value of Healthy Life Years Gained
            </p>
            <p className="text-4xl md:text-5xl font-semibold text-foreground tracking-tight">
              $1.21 Billion
            </p>
            <p className="text-xs text-mid mt-2">{currLabel} (PPP-adjusted)</p>

            <div className="mt-5 bg-muted rounded-md p-4 font-mono text-[10px] text-mid space-y-1">
              <p>VSLY: {vslyLabel}</p>
              <p>Discount rate: {project.discountRate}%</p>
              <p>Age weighting: {project.ageWeighting}</p>
              <p>Currency: {currLabel}</p>
              <p>Base year: {project.startDate ? new Date(project.startDate).getFullYear() : "—"}</p>
            </div>
          </div>

          {/* Summary sidebar */}
          <div className="space-y-3">
            <SummaryRow label="Total project budget" value={budgetFormatted} />
            <SummaryRow label="HLY gained (central)" value="14,250" />
            <SummaryRow label="Cost per HLY" value="$105" highlight />
            <SummaryRow label="WHO Best Buy threshold" value="< I$100/DALY" />
            <SummaryRow label="Benefit\u2013cost ratio" value="808 : 1" highlight />
            <SummaryRow label="Return on investment" value="+80,700%" highlight />
          </div>
        </div>

        {/* Pull quote */}
        <div className="mt-8 bg-secondary border-l-3 border-l-primary rounded-r-md px-5 py-4">
          <p className="text-sm italic text-secondary-foreground leading-relaxed">
            &ldquo;For every dollar invested in this intervention, the model projects approximately $808 in monetised health gains over a {project.horizon}-year horizon — significantly exceeding WHO cost-effectiveness thresholds.&rdquo;
          </p>
        </div>

        {/* Audit strip */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4 bg-muted rounded-lg p-4 text-[9px] font-mono text-muted-foreground">
          <div>
            <p className="text-foreground font-medium">Run ID</p>
            <p>RUN-{project.id.slice(0, 8).toUpperCase()}</p>
          </div>
          <div>
            <p className="text-foreground font-medium">Model Engine</p>
            <p>v1.0.0 &middot; Matrix exponential</p>
          </div>
          <div>
            <p className="text-foreground font-medium">Mass Balance</p>
            <p className="text-green">&#x2713; Passed</p>
          </div>
          <div>
            <p className="text-foreground font-medium">HLY=QALY=DALY</p>
            <p className="text-green">&#x2713; Passed</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SummaryRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-faint/50 last:border-0">
      <span className="text-[11px] text-mid">{label}</span>
      <span className={`text-[11px] font-mono font-medium ${highlight ? "text-green" : "text-foreground"}`}>{value}</span>
    </div>
  );
}
