"use client";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Info } from "lucide-react";

export interface FormulaStep {
  label: string;
  formula: string;
  calculation: string;
  result: string;
}

interface FormulaTooltipProps {
  children: React.ReactNode;
  title: string;
  steps: FormulaStep[];
  className?: string;
  showIcon?: boolean;
}

export function FormulaTooltip({
  children,
  title,
  steps,
  className = "",
  showIcon = true,
}: FormulaTooltipProps) {
  return (
    <TooltipProvider delay={200}>
      <Tooltip>
        <TooltipTrigger className={`inline-flex items-center gap-1 cursor-help border-none bg-transparent p-0 ${className}`}>
          {children}
          {showIcon && (
            <Info className="w-3 h-3 text-muted-foreground/60 hover:text-muted-foreground transition-colors" />
          )}
        </TooltipTrigger>
        <TooltipContent
          side="top"
          align="center"
          className="max-w-md p-0 bg-slate-900 border-slate-700"
        >
          <div className="p-3">
            <div className="text-xs font-semibold text-white mb-2 pb-2 border-b border-slate-700">
              {title}
            </div>
            <div className="space-y-2">
              {steps.map((step, idx) => (
                <div key={idx} className="text-[11px]">
                  <div className="text-slate-400 mb-0.5">{step.label}</div>
                  <div className="font-mono text-cyan-400 text-[10px]">
                    {step.formula}
                  </div>
                  <div className="font-mono text-slate-300 text-[10px] mt-0.5">
                    = {step.calculation}
                  </div>
                  <div className="font-mono text-emerald-400 text-[10px] font-medium">
                    = {step.result}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// Helper to format numbers for display in formulas
export function fNum(value: number, decimals: number = 2): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return value.toLocaleString(undefined, { maximumFractionDigits: decimals });
  }
  return value.toFixed(decimals);
}

export function fPct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function fCurrency(value: number): string {
  if (value >= 1_000_000_000) {
    return `$${(value / 1_000_000_000).toFixed(2)}B`;
  }
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`;
  }
  if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(2)}K`;
  }
  return `$${value.toFixed(2)}`;
}

// Pre-built formula generators for common calculations
export function getHlyFormula(params: {
  targetPopulation: number;
  baselinePrevalence: number;
  efficacy: number;
  coverageRate: number;
  implementationFactor: number;
  disabilityWeight: number;
  avgYearsWithDisease: number;
  horizonYears: number;
  totalHly: number;
}): FormulaStep[] {
  const adjustedEffect = params.efficacy * params.coverageRate * params.implementationFactor;
  const casesPrevented = params.targetPopulation * params.baselinePrevalence * adjustedEffect;
  const utilityGain = 1 - params.disabilityWeight;
  const hlyPerCase = params.avgYearsWithDisease * utilityGain;

  return [
    {
      label: "Step 1: Adjusted Effect",
      formula: "efficacy × coverage × implementation",
      calculation: `${fPct(params.efficacy)} × ${fPct(params.coverageRate)} × ${fPct(params.implementationFactor)}`,
      result: fPct(adjustedEffect),
    },
    {
      label: "Step 2: Cases Prevented/Year",
      formula: "population × prevalence × adjusted_effect",
      calculation: `${fNum(params.targetPopulation, 0)} × ${fPct(params.baselinePrevalence)} × ${fPct(adjustedEffect)}`,
      result: fNum(casesPrevented, 1),
    },
    {
      label: "Step 3: Utility Gain",
      formula: "1 - disability_weight",
      calculation: `1 - ${params.disabilityWeight.toFixed(3)}`,
      result: utilityGain.toFixed(3),
    },
    {
      label: "Step 4: HLY per Case",
      formula: "avg_years_diseased × utility_gain",
      calculation: `${params.avgYearsWithDisease.toFixed(1)} × ${utilityGain.toFixed(3)}`,
      result: hlyPerCase.toFixed(2),
    },
    {
      label: "Step 5: Total HLY (with ramp-up)",
      formula: "Σ(cases × ramp_factor × hly_per_case)",
      calculation: `summed over ${params.horizonYears} years`,
      result: fNum(params.totalHly, 1),
    },
  ];
}

export function getDollarValueFormula(params: {
  totalHly: number;
  vslyUsd: number;
  dollarValue: number;
}): FormulaStep[] {
  return [
    {
      label: "Monetized Value",
      formula: "total_hly × vsly_usd",
      calculation: `${fNum(params.totalHly, 1)} × ${fCurrency(params.vslyUsd)}`,
      result: fCurrency(params.dollarValue),
    },
  ];
}

export function getCostPerHlyFormula(params: {
  budgetUsd: number;
  totalHly: number;
  costPerHly: number;
}): FormulaStep[] {
  return [
    {
      label: "Cost-Effectiveness",
      formula: "budget / total_hly",
      calculation: `${fCurrency(params.budgetUsd)} / ${fNum(params.totalHly, 1)}`,
      result: fCurrency(params.costPerHly),
    },
  ];
}

export function getCasesPreventedFormula(params: {
  targetPopulation: number;
  baselinePrevalence: number;
  adjustedEffect: number;
  casesPreventedPerYear: number;
}): FormulaStep[] {
  return [
    {
      label: "Cases Prevented Per Year",
      formula: "population × prevalence × adjusted_effect",
      calculation: `${fNum(params.targetPopulation, 0)} × ${fPct(params.baselinePrevalence)} × ${fPct(params.adjustedEffect)}`,
      result: fNum(params.casesPreventedPerYear, 1),
    },
  ];
}

export function getAdjustedEffectFormula(params: {
  efficacy: number;
  coverageRate: number;
  implementationFactor: number;
  adjustedEffect: number;
}): FormulaStep[] {
  return [
    {
      label: "Population-Level Effect",
      formula: "efficacy × coverage × implementation",
      calculation: `${fPct(params.efficacy)} × ${fPct(params.coverageRate)} × ${fPct(params.implementationFactor)}`,
      result: fPct(params.adjustedEffect),
    },
  ];
}
