import Link from "next/link";
import { Button } from "@/components/ui/button";
import { TopBar } from "@/components/shared/top-bar";
import { ProjectList } from "@/components/project-list";
import { getAllProjects } from "@/lib/projects";
import { Plus } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ProjectListPage() {
  const projects = await getAllProjects();

  return (
    <>
      <TopBar subtitle="Impact Calculator">
        <Link href="/projects/new">
          <Button size="sm" className="gap-1.5">
            <Plus className="size-3.5" />
            New Project
          </Button>
        </Link>
      </TopBar>

      <div className="max-w-[900px] mx-auto px-4 md:px-6 pt-10 pb-20">
        <div className="flex items-baseline justify-between mb-6">
          <div>
            <h1 className="text-xl font-semibold text-foreground">Projects</h1>
            <p className="text-xs text-muted-foreground mt-1">
              {projects.length} project{projects.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        <ProjectList projects={projects} />
      </div>
    </>
  );
}
