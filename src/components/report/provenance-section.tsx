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
  default_efficacy: "Default Efficacy",
};

interface SourceRef {
  name: string;
  url: string | null;
  type: string | null;
}

function ProvenanceRow({
  field,
  provenance,
  confidence,
  reasoning,
  sources,
  requiresReview,
}: {
  field: string;
  provenance: string;
  confidence: string;
  reasoning?: string;
  sources?: SourceRef[];
  requiresReview: boolean;
}) {
  return (
    <div className="border-b border-border/40 last:border-0 py-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[11px] font-medium text-foreground">
          {FIELD_LABELS[field] || field}
          {requiresReview && (
            <span className="ml-2 text-[9px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded">
              Needs Review
            </span>
          )}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-muted-foreground">
            {PROVENANCE_LABELS[provenance] || provenance}
          </span>
          <span
            className={`text-[9px] px-1.5 py-0.5 rounded border ${
              CONFIDENCE_COLORS[confidence] || "bg-gray-100 text-gray-800"
            }`}
          >
            {confidence}
          </span>
        </div>
      </div>
      {reasoning && (
        <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">
          {reasoning}
        </p>
      )}
      {sources && sources.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {sources.map((source, idx) => (
            <span key={idx} className="inline-flex items-center gap-1">
              {source.url ? (
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[9px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded hover:bg-blue-100 transition-colors flex items-center gap-1"
                >
                  <span>{source.name}</span>
                  <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              ) : (
                <span className="text-[9px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                  {source.name}
                </span>
              )}
            </span>
          ))}
        </div>
      )}
    </div>
  );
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
      <CardContent className="px-7 py-6 space-y-5">
        {hasProvenance ? (
          <>
            {/* AI Estimation Summary */}
            {aiMetadata && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-lg">🤖</span>
                  <span className="text-xs font-semibold text-blue-900">
                    AI-Assisted Data Acquisition
                  </span>
                  {aiMetadata.overall_confidence && (
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded border ${
                        CONFIDENCE_COLORS[aiMetadata.overall_confidence] ||
                        "bg-gray-100"
                      }`}
                    >
                      {aiMetadata.overall_confidence} confidence
                    </span>
                  )}
                </div>
                <div className="space-y-1 text-[10px] text-blue-800">
                  {aiMetadata.model_used && (
                    <p>
                      <span className="text-blue-600">Model:</span>{" "}
                      {aiMetadata.model_used}
                    </p>
                  )}
                  {aiMetadata.timestamp && (
                    <p>
                      <span className="text-blue-600">Timestamp:</span>{" "}
                      {new Date(aiMetadata.timestamp).toLocaleString()}
                    </p>
                  )}
                  {aiMetadata.ai_estimated_fields &&
                    aiMetadata.ai_estimated_fields.length > 0 && (
                      <p>
                        <span className="text-blue-600">Fields Estimated:</span>{" "}
                        {aiMetadata.ai_estimated_fields.length} parameters
                      </p>
                    )}
                </div>

                {/* Caveats */}
                {aiMetadata.overall_caveats &&
                  aiMetadata.overall_caveats.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-blue-200">
                      <p className="text-[10px] font-semibold text-blue-900 mb-1">
                        Caveats:
                      </p>
                      <ul className="text-[10px] text-blue-700 space-y-0.5">
                        {aiMetadata.overall_caveats.map((caveat, i) => (
                          <li key={i}>• {caveat}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                {/* Recommendations */}
                {aiMetadata.recommendations &&
                  aiMetadata.recommendations.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-blue-200">
                      <p className="text-[10px] font-semibold text-blue-900 mb-1">
                        Recommendations:
                      </p>
                      <ul className="text-[10px] text-blue-700 space-y-0.5">
                        {aiMetadata.recommendations.map((rec, i) => (
                          <li key={i}>• {rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
              </div>
            )}

            {/* Review Required Warning */}
            {simulation?.requires_review && reviewFlags.length > 0 && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-lg">⚠️</span>
                  <span className="text-xs font-semibold text-orange-900">
                    Expert Review Recommended
                  </span>
                </div>
                <p className="text-[10px] text-orange-700">
                  The following parameters have low confidence and should be
                  validated by a domain expert:
                </p>
                <div className="flex flex-wrap gap-1 mt-2">
                  {reviewFlags.map((field) => (
                    <span
                      key={field}
                      className="text-[9px] bg-orange-100 text-orange-800 px-2 py-0.5 rounded"
                    >
                      {FIELD_LABELS[field] || field}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Per-Field Provenance */}
            <div>
              <p className="text-xs font-semibold text-foreground mb-3">
                Parameter Sources & Reasoning
              </p>
              <div className="bg-muted rounded-lg px-4 py-2">
                {Object.entries(provenance).map(([field, source]) => (
                  <ProvenanceRow
                    key={field}
                    field={field}
                    provenance={source}
                    confidence={confidence?.[field] || "unknown"}
                    reasoning={reasoning?.[field]}
                    sources={sources?.[field]}
                    requiresReview={reviewFlags.includes(field)}
                  />
                ))}
              </div>
            </div>

            {/* Data Sources Summary */}
            {simulation?.data_sources && (
              <div className="bg-secondary border border-primary/10 rounded-md px-4 py-3">
                <p className="text-xs font-semibold text-foreground mb-2">
                  Data Acquisition Method:
                </p>
                <div className="space-y-1">
                  <p className="text-[10px] text-muted-foreground">
                    • AI Primary:{" "}
                    <span className="text-mid">
                      {(simulation.data_sources as Record<string, unknown>)
                        .ai_is_primary
                        ? "✓ Yes"
                        : "No"}
                    </span>
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    • Data Complete:{" "}
                    <span className="text-mid">
                      {(simulation.data_sources as Record<string, unknown>)
                        .complete
                        ? "✓ Yes"
                        : "Partial"}
                    </span>
                  </p>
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
