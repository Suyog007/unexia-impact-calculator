"use client";

import { useEffect, useCallback } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SectionCard } from "../section-card";
import { Field } from "../field";
import { FieldWithSource } from "../field-with-source";
import { InfoBox } from "../info-box";
import { useProjectStore } from "../project-provider";
import {
  REMISSION_APPLICABLE_OPTIONS,
  YES_NO_OPTIONS,
} from "@/lib/constants";
import { fetchAIEstimates } from "@/app/actions/ai-estimates";
import { Loader2, Sparkles, AlertCircle } from "lucide-react";

export function SectionLifeTable() {
  const data = useProjectStore((s) => s.data);
  const sel = useProjectStore((s) => s.sel);
  const errors = useProjectStore((s) => s.errors);

  // AI estimates state
  const aiEstimates = useProjectStore((s) => s.aiEstimates);
  const aiEstimatesLoading = useProjectStore((s) => s.aiEstimatesLoading);
  const aiEstimatesError = useProjectStore((s) => s.aiEstimatesError);
  const fieldProvenance = useProjectStore((s) => s.fieldProvenance);
  const setAIEstimates = useProjectStore((s) => s.setAIEstimates);
  const setAIEstimatesLoading = useProjectStore((s) => s.setAIEstimatesLoading);
  const setAIEstimatesError = useProjectStore((s) => s.setAIEstimatesError);
  const applyAIEstimates = useProjectStore((s) => s.applyAIEstimates);
  const updateWithProvenance = useProjectStore((s) => s.updateWithProvenance);
  const getFieldEstimate = useProjectStore((s) => s.getFieldEstimate);

  // Fetch AI estimates when section loads
  const fetchEstimates = useCallback(async () => {
    // Need country and health area to fetch estimates
    if (!data.country || !data.healthArea) {
      return;
    }

    // Don't refetch if we already have estimates
    if (aiEstimates) {
      return;
    }

    setAIEstimatesLoading(true);
    setAIEstimatesError(null);

    const result = await fetchAIEstimates(
      data.country,
      data.healthArea,
      data.interventionType || undefined
    );

    if (result.success && result.data) {
      setAIEstimates(result.data);
      // Auto-apply estimates to empty fields
      setTimeout(() => {
        applyAIEstimates();
      }, 0);
    } else {
      setAIEstimatesError(result.error || 'Failed to fetch estimates');
    }

    setAIEstimatesLoading(false);
  }, [
    data.country,
    data.healthArea,
    data.interventionType,
    aiEstimates,
    setAIEstimates,
    setAIEstimatesLoading,
    setAIEstimatesError,
    applyAIEstimates,
  ]);

  useEffect(() => {
    fetchEstimates();
  }, [fetchEstimates]);

  // Handler for field changes that marks as user override
  const handleFieldChange = (field: 'incidenceRate' | 'remissionRate' | 'mortalityRelativeRisk') => (value: string) => {
    updateWithProvenance(field, value, 'user_override');
  };

  // Determine if we need to show loading state
  // Show loading if: actively loading OR (need to fetch but haven't started yet)
  const needsToFetch = !aiEstimates && data.country && data.healthArea;
  const showLoading = aiEstimatesLoading || needsToFetch;

  // Show full loading overlay when fetching or about to fetch
  if (showLoading) {
    return (
      <SectionCard
        id="s4b"
        num="04b"
        title="Life Table Inputs"
        desc="Disease transition parameters for the cohort simulation model"
      >
        <div className="flex flex-col items-center justify-center gap-4 py-16 px-8">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-purple-500/20 animate-ping" />
            <div className="relative bg-purple-100 rounded-full p-4">
              <Sparkles className="w-8 h-8 text-purple-600 animate-pulse" />
            </div>
          </div>
          <div className="text-center space-y-2">
            <h3 className="text-lg font-semibold text-foreground">
              Loading AI Estimates
            </h3>
            <p className="text-sm text-muted-foreground max-w-md">
              Analyzing epidemiological data for <strong>{data.healthArea || "your health area"}</strong> in{" "}
              <strong>{data.country || "your country"}</strong>...
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <Loader2 className="w-4 h-4 animate-spin text-purple-500" />
              <span className="text-xs text-muted-foreground">
                Searching WHO, GBD, and national health surveys
              </span>
            </div>
          </div>
        </div>
      </SectionCard>
    );
  }

  return (
    <SectionCard
      id="s4b"
      num="04b"
      title="Life Table Inputs"
      desc="Disease transition parameters for the cohort simulation model"
    >
      {/* Info box with AI status */}
      <InfoBox>
        <div className="flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-purple-500 mt-0.5 flex-shrink-0" />
          <div>
            <p>
              These parameters drive the multi-state life table engine. Values are{" "}
              <strong>automatically estimated by AI</strong> based on your country ({data.country || "not selected"})
              and health area ({data.healthArea || "not selected"}).
            </p>
            <p className="mt-1 text-muted-foreground">
              You can override any value with study-specific data if available.
              Click &quot;Sources&quot; under each field to see the references used.
            </p>
          </div>
        </div>
      </InfoBox>

      {/* Error state */}
      {aiEstimatesError && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <div>
            <p className="font-medium">Failed to fetch AI estimates</p>
            <p className="text-red-600">{aiEstimatesError}</p>
            <p className="mt-1 text-red-500">
              You can still enter values manually below.
            </p>
          </div>
        </div>
      )}

      {/* AI estimates summary */}
      {aiEstimates && !aiEstimatesLoading && (
        <div className="flex items-center gap-2 p-3 bg-purple-50 border border-purple-200 rounded-lg text-sm">
          <Sparkles className="w-4 h-4 text-purple-500" />
          <span className="text-purple-700">
            AI estimates loaded with{" "}
            <strong className="capitalize">{aiEstimates.overallConfidence}</strong> confidence
            {aiEstimates.modelUsed && ` (${aiEstimates.modelUsed})`}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <FieldWithSource
          label="Incidence Hazard (i)"
          hint="Annual probability of becoming diseased"
          note="Per-person annual rate of transitioning from healthy to diseased state. E.g., 0.015 = 1.5% per year."
          type="number"
          placeholder="e.g. 0.015"
          step="0.001"
          min="0"
          max="1"
          value={data.incidenceRate}
          onChange={handleFieldChange('incidenceRate')}
          estimate={getFieldEstimate('incidenceRate')}
          provenance={fieldProvenance.incidenceRate}
          error={errors.incidenceRate}
        />

        <FieldWithSource
          label="Remission Hazard (r)"
          hint="Annual probability of recovery"
          note="Per-person annual rate of transitioning from diseased back to healthy. Set to 0 for chronic conditions."
          type="number"
          placeholder="e.g. 0.02"
          step="0.001"
          min="0"
          max="1"
          value={data.remissionRate}
          onChange={handleFieldChange('remissionRate')}
          estimate={getFieldEstimate('remissionRate')}
          provenance={fieldProvenance.remissionRate}
          error={errors.remissionRate}
        />

        <FieldWithSource
          label="Excess Mortality Relative Risk (RR)"
          hint="Mortality multiplier for diseased vs healthy"
          note="The factor by which mortality is higher in the diseased state. E.g., RR=2 means twice as likely to die."
          type="number"
          placeholder="e.g. 1.5"
          step="0.1"
          min="1"
          value={data.mortalityRelativeRisk}
          onChange={handleFieldChange('mortalityRelativeRisk')}
          estimate={getFieldEstimate('mortalityRelativeRisk')}
          provenance={fieldProvenance.mortalityRelativeRisk}
          error={errors.mortalityRelativeRisk}
        />

        <Field
          label="Is Remission Applicable?"
          hint="Can people recover from this condition?"
        >
          <Select
            value={data.remissionApplicable}
            onValueChange={sel("remissionApplicable")}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select..." />
            </SelectTrigger>
            <SelectContent>
              {REMISSION_APPLICABLE_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field
          label="Do Rates Vary by Age/Sex?"
          hint="Use age-specific transition rates"
          note="If yes, the model will use age-stratified incidence and mortality rates from the life table data."
        >
          <Select
            value={data.ageSpecificRates}
            onValueChange={sel("ageSpecificRates")}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select..." />
            </SelectTrigger>
            <SelectContent>
              {YES_NO_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field
          label="Do Rates Change Over Time?"
          hint="Time-varying transition parameters"
          note="If yes, rates will be adjusted based on secular trends (e.g., declining mortality over time)."
        >
          <Select
            value={data.rateChangeOverTime}
            onValueChange={sel("rateChangeOverTime")}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select..." />
            </SelectTrigger>
            <SelectContent>
              {YES_NO_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
    </SectionCard>
  );
}
