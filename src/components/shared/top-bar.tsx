"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

interface TopBarProps {
  subtitle?: string;
  /** Legacy percentage-based progress */
  progress?: number;
  statusReady?: boolean;
  /** Step-based progress for wizard mode */
  currentStep?: number;
  totalSteps?: number;
  children?: React.ReactNode;
}

export function TopBar({ subtitle, progress, statusReady, currentStep, totalSteps, children }: TopBarProps) {
  const stepProgress = currentStep != null && totalSteps ? Math.round(((currentStep - 1) / totalSteps) * 100) : undefined;
  const displayProgress = stepProgress ?? progress;

  return (
    <div className="sticky top-0 z-50 bg-ink px-4 md:px-10 h-14 flex items-center justify-between">
      <Link href="/" className="font-mono text-[13px] font-medium text-accent-blue tracking-widest hover:text-accent-blue/80 transition-colors">
        UNEXIA
      </Link>
      {subtitle && (
        <span className="text-xs text-white/40 font-light hidden sm:block">
          {subtitle}
        </span>
      )}
      <div className="flex items-center gap-4">
        {displayProgress != null && (
          <>
            <span className="font-mono text-[10px] text-white/30 hidden sm:block">
              {currentStep != null && totalSteps
                ? `Step ${currentStep} of ${totalSteps}`
                : "Completion"}
            </span>
            <Progress value={displayProgress} className="w-28" />
            <Badge
              variant="secondary"
              className={
                (statusReady || (currentStep != null && totalSteps && currentStep === totalSteps))
                  ? "bg-green-bg text-green border-green/20 font-mono text-[10px] uppercase tracking-wide"
                  : "bg-faint text-light border-faint font-mono text-[10px] uppercase tracking-wide"
              }
            >
              {(statusReady || (currentStep != null && totalSteps && currentStep === totalSteps))
                ? "\u25cf Ready"
                : "\u25cf Draft"}
            </Badge>
          </>
        )}
        {children}
      </div>
    </div>
  );
}
