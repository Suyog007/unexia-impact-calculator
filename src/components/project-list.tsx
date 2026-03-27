"use client";

import { useCallback, useOptimistic, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getGroupedLabel,
  getLabel,
  HEALTH_AREA_GROUPS,
  FUNDER_OPTIONS,
} from "@/lib/constants";
import { deleteLocalProject } from "@/lib/local-projects";
import type { ProjectData } from "@/lib/types";
import { Plus, Trash2 } from "lucide-react";

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-faint text-light border-faint",
  submitted: "bg-accent-bg text-accent-blue border-accent-blue/20",
  complete: "bg-green-bg text-green border-green/20",
};

export function ProjectList({ projects }: { projects: ProjectData[] }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [optimisticProjects, removeOptimistic] = useOptimistic(
    projects,
    (state, deletedId: string) => state.filter((p) => p.id !== deletedId),
  );

  const handleDelete = useCallback(
    (id: string, name: string) => {
      if (!confirm(`Delete "${name || "Untitled project"}"?`)) return;
      startTransition(() => {
        removeOptimistic(id);
        deleteLocalProject(id);
      });
    },
    [removeOptimistic],
  );

  if (optimisticProjects.length === 0) {
    return (
      <Card className="py-16">
        <CardContent className="flex flex-col items-center text-center gap-4">
          <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center">
            <Plus className="size-6 text-primary" />
          </div>
          <div>
            <p className="text-[15px] font-semibold text-foreground mb-1">
              No projects yet
            </p>
            <p className="text-xs text-muted-foreground">
              Create your first impact projection to get started.
            </p>
          </div>
          <Link href="/projects/new">
            <Button className="gap-1.5">
              <Plus className="size-3.5" />
              New Project
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {optimisticProjects.map((p) => (
        <Card
          key={p.id}
          className="cursor-pointer transition-all duration-150 hover:shadow-md hover:-translate-y-px"
          onClick={() => router.push(`/projects/${p.id}`)}
        >
          <CardContent className="flex items-center gap-5 py-4">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">
                {p.projectName || "Untitled project"}
              </p>
              <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground">
                {p.country && <span>{p.country}</span>}
                {p.country && p.healthArea && (
                  <span className="text-faint">&middot;</span>
                )}
                {p.healthArea && (
                  <span>
                    {getGroupedLabel(HEALTH_AREA_GROUPS, p.healthArea)}
                  </span>
                )}
                {p.funder && (
                  <>
                    <span className="text-faint">&middot;</span>
                    <span>
                      {getLabel(
                        FUNDER_OPTIONS as unknown as Array<{
                          value: string;
                          label: string;
                        }>,
                        p.funder,
                      )}
                    </span>
                  </>
                )}
              </div>
            </div>
            <Badge
              variant="secondary"
              className={`font-mono text-[10px] uppercase tracking-wide shrink-0 ${STATUS_STYLES[p.status] ?? ""}`}
            >
              {p.status}
            </Badge>
            <span className="text-[11px] text-muted-foreground whitespace-nowrap shrink-0 w-14 text-right">
              {relativeTime(p.updatedAt)}
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              className="shrink-0 text-muted-foreground hover:text-destructive hover:border-destructive hover:bg-destructive/5"
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(p.id, p.projectName);
              }}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
