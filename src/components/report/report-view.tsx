"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TopBar } from "@/components/shared/top-bar";
import { CoverSection } from "./cover-section";
import { ContextSection } from "./context-section";
import { ImpactResultsSection } from "./impact-results-section";
import { EvidenceSection } from "./evidence-section";
import { ParametersSection } from "./parameters-section";
import { ProvenanceSection } from "./provenance-section";
import { MilestonesSection } from "./milestones-section";
import { OracleFeedSection } from "./oracle-feed-section";
import { EconomicSection } from "./economic-section";
import type { ProjectData } from "@/lib/types";
import type { SimulationResult } from "@/app/actions/simulation";
import { ArrowLeft } from "lucide-react";

export function ReportView({
  project,
  simulation
}: {
  project: ProjectData;
  simulation?: SimulationResult | null;
}) {
  return (
    <>
      <TopBar subtitle={project.projectName || "Impact Report"}>
        <Link href="/">
          <Button variant="outline" size="sm" className="gap-1.5 border-white/20 text-white/60 hover:text-white hover:border-white/40 bg-transparent hover:bg-white/5">
            <ArrowLeft className="size-3.5" />
            Projects
          </Button>
        </Link>
        <Badge variant="secondary" className="bg-green-bg text-green border-green/20 font-mono text-[10px] uppercase tracking-wide">
          {project.status}
        </Badge>
      </TopBar>

      <div className="max-w-[1060px] mx-auto px-4 md:px-6 pt-10 pb-20 space-y-6">
        <CoverSection project={project} simulation={simulation} />
        <ContextSection project={project} />
        <ImpactResultsSection project={project} simulation={simulation} />
        <EvidenceSection project={project} simulation={simulation} />
        <ParametersSection project={project} simulation={simulation} />
        <ProvenanceSection project={project} simulation={simulation} />
        <MilestonesSection project={project} />
        <OracleFeedSection project={project} />
        <EconomicSection project={project} simulation={simulation} />
      </div>
    </>
  );
}
