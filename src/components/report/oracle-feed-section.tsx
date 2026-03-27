import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProjectData } from "@/lib/types";

const FEED_ITEMS = [
  {
    time: "2h ago",
    tag: "Update",
    tagColor: "bg-accent-bg text-accent-blue",
    text: "Retail price index updated",
    detail: "+26% vs baseline — excise tax impact tracked",
    source: "WHO GHO · Auto-ingested",
  },
  {
    time: "6h ago",
    tag: "Alert",
    tagColor: "bg-amber-bg text-[#92400E]",
    text: "Illicit trade signal detected",
    detail: "NLP scan flagged 4 news articles referencing smuggling routes",
    source: "Oracle NLP · Awaiting review",
  },
  {
    time: "1d ago",
    tag: "Verified",
    tagColor: "bg-green-bg text-green",
    text: "WHO GHO annual data refresh",
    detail: "Updated mortality and morbidity tables ingested",
    source: "WHO GHO · Human verified",
  },
  {
    time: "3d ago",
    tag: "Update",
    tagColor: "bg-accent-bg text-accent-blue",
    text: "Quit line registration milestone approaching",
    detail: "Current reach at 78% of M-02 target",
    source: "Program data · Auto-ingested",
  },
  {
    time: "5d ago",
    tag: "Verified",
    tagColor: "bg-green-bg text-green",
    text: "M-01 verification document uploaded",
    detail: "Excise tax regulation gazette confirmed",
    source: "Official Gazette · Human verified",
  },
];

export function OracleFeedSection({ project }: { project: ProjectData }) {
  return (
    <Card className="bg-ink border-ink overflow-hidden">
      <CardHeader className="border-b border-white/10 px-7 flex-row items-baseline gap-3.5">
        <span className="text-primary font-mono text-xs">&#x25CE;</span>
        <CardTitle className="text-[15px] font-semibold text-white">Impact Oracle &middot; Real-Time Evidence Stream</CardTitle>
        <span className="ml-auto text-[10px] text-white/30 font-mono">Last 30 days &middot; Auto-refreshed every 24h</span>
      </CardHeader>
      <CardContent className="px-7 py-4">
        <div className="divide-y divide-white/5">
          {FEED_ITEMS.map((item, i) => (
            <div key={i} className="py-3 flex items-start gap-4">
              <span className="text-[10px] text-white/20 font-mono w-14 shrink-0 pt-0.5">{item.time}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <Badge className={`${item.tagColor} text-[9px] font-mono border-0`}>{item.tag}</Badge>
                  <span className="text-xs font-semibold text-white">{item.text}</span>
                </div>
                <p className="text-[11px] text-white/40">{item.detail}</p>
              </div>
              <span className="text-[9px] text-white/20 font-mono shrink-0 text-right max-w-[140px]">{item.source}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
