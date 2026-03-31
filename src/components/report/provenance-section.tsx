import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProjectData } from "@/lib/types";
import type { SimulationResult } from "@/app/actions/simulation";

const PROVENANCE_LABELS: Record<string, string> = {
  gbd_api: "GBD API",
  un_wpp_api: "UN WPP API",
  static_fallback: "Static Fallback",
  ai_estimated: "AI Estimated",
  user_override: "User Override",
  default: "Default",
};

const PROVENANCE_COLORS: Record<string, string> = {
  gbd_api: "bg-purple-100 text-purple-800",
  un_wpp_api: "bg-indigo-100 text-indigo-800",
  static_fallback: "bg-gray-100 text-gray-800",
  ai_estimated: "bg-blue-100 text-blue-800",
  user_override: "bg-teal-100 text-teal-800",
  default: "bg-gray-100 text-gray-600",
};

const CONFIDENCE_COLORS: Record<string, string> = {
  high: "bg-green-100 text-green-800 border-green-200",
  medium: "bg-yellow-100 text-yellow-800 border-yellow-200",
  low: "bg-red-100 text-red-800 border-red-200",
};

const FIELD_LABELS: Record<string, string> = {
  baseline_prevalence: "Baseline Prevalence",
  disability_weight: "Disability Weight",
  vsly_usd: "VSLY (USD)",
  average_years_with_disease: "Avg Years with Disease",
  incidence_rate: "Incidence Rate",
  remission_rate: "Remission Rate",
  mortality_relative_risk: "Mortality Relative Risk",
  efficacy: "Intervention Efficacy",
};

// Format values based on field type
function formatValue(field: string, value: number | undefined | null): string {
  if (value === undefined || value === null) return "—";

  switch (field) {
    case "baseline_prevalence":
    case "incidence_rate":
    case "remission_rate":
    case "efficacy":
      return `${(value * 100).toFixed(2)}%`;
    case "disability_weight":
      return value.toFixed(3);
    case "vsly_usd":
      return `$${value.toLocaleString()}`;
    case "average_years_with_disease":
      return `${value.toFixed(1)} years`;
    case "mortality_relative_risk":
      return `${value.toFixed(2)}x`;
    default:
      return value.toString();
  }
}

interface SourceRef {
  name: string;
  url: string | null;
  type: string | null;
}

function ParameterCard({
  field,
  value,
  provenance,
  confidence,
  reasoning,
  sources,
  requiresReview,
}: {
  field: string;
  value: string;
  provenance: string;
  confidence: string;
  reasoning?: string;
  sources?: SourceRef[];
  requiresReview: boolean;
}) {
  return (
    <div className={`border rounded-lg p-4 ${requiresReview ? "border-orange-300 bg-orange-50/30" : "border-border bg-white"}`}>
      {/* Header: Field name + Value */}
      <div className="flex items-start justify-between mb-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-foreground">
              {FIELD_LABELS[field] || field}
            </span>
            {requiresReview && (
              <span className="text-[8px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded font-medium">
                NEEDS REVIEW
              </span>
            )}
          </div>
        </div>
        <div className="text-right">
          <span className="text-lg font-bold text-foreground">{value}</span>
        </div>
      </div>

      {/* Tags: Source + Confidence */}
      <div className="flex items-center gap-2 mb-2">
        <span className={`text-[9px] px-2 py-0.5 rounded font-medium ${PROVENANCE_COLORS[provenance] || "bg-gray-100 text-gray-800"}`}>
          {PROVENANCE_LABELS[provenance] || provenance}
        </span>
        <span
          className={`text-[9px] px-2 py-0.5 rounded border font-medium ${
            CONFIDENCE_COLORS[confidence] || "bg-gray-100 text-gray-800"
          }`}
        >
          {confidence} confidence
        </span>
      </div>

      {/* Reasoning */}
      {reasoning && (
        <p className="text-[10px] text-muted-foreground leading-relaxed mb-2">
          {reasoning}
        </p>
      )}

      {/* Source URLs */}
      {sources && sources.length > 0 && (
        <div className="pt-2 border-t border-border/50">
          <p className="text-[9px] font-medium text-muted-foreground mb-1.5">Sources:</p>
          <div className="flex flex-wrap gap-1.5">
            {sources.map((source, idx) => (
              <span key={idx} className="inline-flex items-center gap-1">
                {source.url ? (
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[9px] bg-blue-50 text-blue-700 px-2 py-1 rounded hover:bg-blue-100 transition-colors flex items-center gap-1 border border-blue-200"
                  >
                    <span>{source.name}</span>
                    <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                ) : (
                  <span className="text-[9px] bg-gray-100 text-gray-600 px-2 py-1 rounded border border-gray-200">
                    {source.name}
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Get parameter value from simulation result
function getParameterValue(
  field: string,
  simulation: SimulationResult
): number | undefined {
  // First try to get from field_values (includes all AI-estimated values)
  if (simulation.field_values && simulation.field_values[field] !== undefined) {
    return simulation.field_values[field];
  }

  // Fallback to direct mappings from simulation.parameters
  const parameterMappings: Record<string, keyof typeof simulation.parameters> = {
    baseline_prevalence: "baseline_prevalence",
    disability_weight: "disability_weight",
    vsly_usd: "vsly_usd",
    default_efficacy: "efficacy",
  };

  if (parameterMappings[field]) {
    return simulation.parameters[parameterMappings[field]] as number;
  }

  return undefined;
}

export function ProvenanceSection({
  project,
  simulation,
}: {
  project: ProjectData;
  simulation?: SimulationResult | null;
}) {
  const provenance = simulation?.field_provenance;
  const confidence = simulation?.field_confidence;
  const reasoning = simulation?.field_reasoning;
  const sources = simulation?.field_sources;
  const aiMetadata = simulation?.ai_estimation_metadata;
  const reviewFlags = simulation?.review_flags || [];

  const hasProvenance = provenance && Object.keys(provenance).length > 0;

  // Separate fields into those needing review and those that don't
  const fieldsNeedingReview = provenance
    ? Object.keys(provenance).filter((f) => reviewFlags.includes(f))
    : [];
  const fieldsOk = provenance
    ? Object.keys(provenance).filter((f) => !reviewFlags.includes(f))
    : [];

  return (
    <Card>
      <CardHeader className="border-b border-border px-7 flex-row items-baseline gap-3.5">
        <Badge
          variant="secondary"
          className="font-mono text-[10px] font-medium rounded px-2 py-0.5 shrink-0"
        >
          06
        </Badge>
        <CardTitle className="text-[15px] font-semibold">
          Data Provenance & Audit Trail
        </CardTitle>
      </CardHeader>
      <CardContent className="px-7 py-6 space-y-6">
        {hasProvenance && simulation ? (
          <>
            {/* AI Estimation Summary Header */}
            {aiMetadata && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🤖</span>
                    <span className="text-sm font-semibold text-blue-900">
                      AI-Estimated Parameters
                    </span>
                  </div>
                  {aiMetadata.overall_confidence && (
                    <span
                      className={`text-[10px] px-2 py-1 rounded border font-medium ${
                        CONFIDENCE_COLORS[aiMetadata.overall_confidence] ||
                        "bg-gray-100"
                      }`}
                    >
                      Overall: {aiMetadata.overall_confidence} confidence
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-4 text-[10px] text-blue-700">
                  {aiMetadata.model_used && (
                    <span>
                      <span className="font-medium text-blue-900">Model:</span>{" "}
                      {aiMetadata.model_used}
                    </span>
                  )}
                  {aiMetadata.timestamp && (
                    <span>
                      <span className="font-medium text-blue-900">Generated:</span>{" "}
                      {new Date(aiMetadata.timestamp).toLocaleString()}
                    </span>
                  )}
                  {aiMetadata.ai_estimated_fields && (
                    <span>
                      <span className="font-medium text-blue-900">Parameters:</span>{" "}
                      {aiMetadata.ai_estimated_fields.length} fields
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* All Parameters Grid */}
            <div>
              <p className="text-sm font-semibold text-foreground mb-4">
                All Estimated Parameters
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(provenance).map(([field, source]) => {
                  const value = getParameterValue(field, simulation);
                  return (
                    <ParameterCard
                      key={field}
                      field={field}
                      value={formatValue(field, value)}
                      provenance={source}
                      confidence={confidence?.[field] || "unknown"}
                      reasoning={reasoning?.[field]}
                      sources={sources?.[field]}
                      requiresReview={reviewFlags.includes(field)}
                    />
                  );
                })}
              </div>
            </div>

            {/* Expert Review Warning - At the bottom */}
            {simulation?.requires_review && fieldsNeedingReview.length > 0 && (
              <div className="bg-orange-50 border-2 border-orange-300 rounded-lg p-5">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">⚠️</span>
                  <div className="flex-1">
                    <h4 className="text-sm font-bold text-orange-900 mb-2">
                      Expert Review Recommended
                    </h4>
                    <p className="text-[11px] text-orange-800 mb-3">
                      The following {fieldsNeedingReview.length} parameters have low/medium confidence
                      and should be validated by a domain expert before using in final reports:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {fieldsNeedingReview.map((field) => (
                        <span
                          key={field}
                          className="text-[10px] bg-orange-100 text-orange-900 px-2.5 py-1 rounded-md border border-orange-300 font-medium"
                        >
                          {FIELD_LABELS[field] || field}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Caveats & Recommendations */}
            {aiMetadata && (aiMetadata.overall_caveats?.length || aiMetadata.recommendations?.length) && (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                {aiMetadata.overall_caveats && aiMetadata.overall_caveats.length > 0 && (
                  <div className="mb-3">
                    <p className="text-[11px] font-semibold text-slate-800 mb-1.5">
                      Caveats:
                    </p>
                    <ul className="text-[10px] text-slate-600 space-y-1">
                      {aiMetadata.overall_caveats.map((caveat, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-slate-400">•</span>
                          <span>{caveat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {aiMetadata.recommendations && aiMetadata.recommendations.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold text-slate-800 mb-1.5">
                      Recommendations:
                    </p>
                    <ul className="text-[10px] text-slate-600 space-y-1">
                      {aiMetadata.recommendations.map((rec, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-slate-400">•</span>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Data Sources Summary */}
            {simulation?.data_sources && (
              <div className="bg-secondary border border-primary/10 rounded-md px-4 py-3">
                <p className="text-xs font-semibold text-foreground mb-2">
                  Data Acquisition Summary
                </p>
                <div className="flex flex-wrap gap-4 text-[10px] text-muted-foreground">
                  <span>
                    AI Primary:{" "}
                    <span className="font-medium text-foreground">
                      {(simulation.data_sources as Record<string, unknown>).ai_is_primary
                        ? "✓ Yes"
                        : "No"}
                    </span>
                  </span>
                  <span>
                    Data Complete:{" "}
                    <span className="font-medium text-foreground">
                      {(simulation.data_sources as Record<string, unknown>).complete
                        ? "✓ Yes"
                        : "Partial"}
                    </span>
                  </span>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="bg-muted rounded-lg p-6 text-center">
            <p className="text-sm text-muted-foreground">
              Run impact model to see data provenance details
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
