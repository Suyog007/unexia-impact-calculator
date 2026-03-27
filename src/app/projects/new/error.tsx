"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NewProjectError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4">
      <p className="text-sm text-destructive font-medium">
        Failed to create project
      </p>
      <p className="text-xs text-muted-foreground max-w-md text-center">
        {error.message || "An unexpected error occurred."}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={reset}>
          Try again
        </Button>
        <Link href="/">
          <Button variant="outline" size="sm">
            Back to projects
          </Button>
        </Link>
      </div>
    </div>
  );
}
