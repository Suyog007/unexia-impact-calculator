'use client';

import { useState } from 'react';
import { TopBar } from '@/components/shared/top-bar';
import { NAV_SECTIONS } from '@/lib/constants';
import { MOCK_PROJECTS } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { TOTAL_STEPS } from '@/stores/project-store';
import { useProjectStore } from './project-provider';
import { runSimulation, type SimulationResult } from '@/app/actions/simulation';
import { formatCurrency, formatNumber, getCostEffectivenessVerdict } from '@/lib/simulation-utils';
import {
  FormulaTooltip,
  getHlyFormula,
  getDollarValueFormula,
  getCostPerHlyFormula,
  getCasesPreventedFormula,
  fNum,
  fPct,
} from '@/components/shared/formula-tooltip';

import { SectionIdentity } from './sections/section-identity';
import { SectionPopulation } from './sections/section-population';
import { SectionIntervention } from './sections/section-intervention';
import { SectionEvidence } from './sections/section-evidence';
import { SectionLifeTable } from './sections/section-life-table';
import { SectionTimeline } from './sections/section-timeline';
import { SectionBudget } from './sections/section-budget';
import { SectionMilestones } from './sections/section-milestones';
import { SectionModelPreview } from './sections/section-model-preview';
import { SectionIndicators } from './sections/section-indicators';

interface ProjectFormProps {
  onSave: () => void;
  onSaveQuiet?: () => Promise<{ projectId: string } | unknown>; // Save without navigating, returns project ID
  onSubmit: () => void;
  projectId?: string; // For existing projects
}

const SECTION_COMPONENTS = [
  SectionIdentity,
  SectionPopulation,
  SectionIntervention,
  SectionEvidence,
  SectionLifeTable,
  SectionTimeline,
  SectionBudget,
  SectionMilestones,
  SectionModelPreview,
  SectionIndicators,
];

export function ProjectForm({ onSave, onSaveQuiet, onSubmit, projectId }: ProjectFormProps) {
  const currentStep = useProjectStore((s) => s.currentStep);
  const completedSteps = useProjectStore((s) => s.completedSteps);
  const goToStep = useProjectStore((s) => s.goToStep);
  const nextStep = useProjectStore((s) => s.nextStep);
  const prevStep = useProjectStore((s) => s.prevStep);
  const validateAll = useProjectStore((s) => s.validateAll);
  const reset = useProjectStore((s) => s.reset);
  const projectData = useProjectStore((s) => s.data);
  const aiEstimatesLoading = useProjectStore((s) => s.aiEstimatesLoading);
  const aiEstimates = useProjectStore((s) => s.aiEstimates);

  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [simulationError, setSimulationError] = useState<string | null>(null);
  const [showResults, setShowResults] = useState(false);

  const isLastStep = currentStep === TOTAL_STEPS;
  const isFirstStep = currentStep === 1;
  const ActiveSection = SECTION_COMPONENTS[currentStep - 1];

  // Check if we're on section 4b (step 5) and need to load AI estimates
  const isOnLifeTableSection = currentStep === 5;
  const needsAIFetch = Boolean(isOnLifeTableSection && !aiEstimates && projectData.country && projectData.healthArea);
  const isLoadingAI = aiEstimatesLoading || needsAIFetch;

  // Use projectId from props or from project data
  const effectiveProjectId = projectId || projectData.id;

  const handleRunSimulation = async () => {
    if (!validateAll()) return;

    setIsCalculating(true);
    setSimulationError(null);

    try {
      // Save project as draft first to ensure all data is persisted
      // This also returns the project ID (important for new projects)
      let simulationProjectId = effectiveProjectId;

      if (onSaveQuiet) {
        const saveResult = await onSaveQuiet();
        // Check if save returned a project ID (for new projects)
        if (saveResult && typeof saveResult === 'object' && 'projectId' in saveResult) {
          simulationProjectId = (saveResult as { projectId: string }).projectId;
        }
      }

      if (!simulationProjectId) {
        setSimulationError('Project ID not available. Please save the project first.');
        return;
      }

      // Small delay to ensure save completes
      await new Promise(resolve => setTimeout(resolve, 300));

      const result = await runSimulation(simulationProjectId);
      if (result.success) {
        setSimulationResult(result.data);
        setShowResults(true);
      } else {
        setSimulationError(result.error);
      }
    } catch (err) {
      setSimulationError(err instanceof Error ? err.message : 'Failed to run simulation');
    } finally {
      setIsCalculating(false);
    }
  };

  const handleNext = async () => {
    if (isLastStep) {
      // On last step, run simulation instead of navigating
      await handleRunSimulation();
    } else {
      nextStep();
    }
  };

  return (
    <>
      <TopBar subtitle='Project Impact Model — Intake Form' currentStep={currentStep} totalSteps={TOTAL_STEPS} />

      <div className='grid grid-cols-1 md:grid-cols-[220px_1fr] max-w-[1060px] mx-auto px-4 md:px-6 pt-10 gap-8 items-start'>
        {/* Sidebar nav */}
        <aside className='sticky top-20 max-md:static max-md:flex max-md:overflow-x-auto max-md:gap-1 max-md:pb-3'>
          {NAV_SECTIONS.map((sec, i) => {
            const step = i + 1;
            const isCurrent = currentStep === step;
            const isCompleted = completedSteps.has(step);
            const isReachable = isCompleted || isCurrent;
            const canNavigate = isReachable && !isLoadingAI;

            return (
              <button
                key={sec.id}
                type='button'
                disabled={!canNavigate}
                onClick={() => canNavigate && goToStep(step)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-md transition-all duration-150 mb-0.5 w-full text-left ${
                  !canNavigate
                    ? 'opacity-40 cursor-not-allowed'
                    : isCurrent
                      ? 'bg-card shadow-sm ring-1 ring-border/50'
                      : isCompleted
                        ? 'hover:bg-card/60 cursor-pointer'
                        : 'opacity-40 cursor-not-allowed'
                }`}
              >
                <span
                  className={`font-mono text-[10px] w-5 shrink-0 font-medium ${
                    isCurrent ? 'text-primary' : isCompleted ? 'text-green' : 'text-section-num'
                  }`}
                >
                  {sec.num}
                </span>
                <span className={`text-xs ${isCurrent ? 'text-foreground font-medium' : 'text-mid font-normal'}`}>
                  {sec.label}
                </span>
                {isCompleted ? (
                  <svg className='ml-auto w-3.5 h-3.5 shrink-0 text-green' viewBox='0 0 16 16' fill='none'>
                    <circle cx='8' cy='8' r='7' fill='currentColor' opacity='0.15' stroke='currentColor' strokeWidth='1.5' />
                    <path d='M5 8.5l2 2 4-4.5' stroke='currentColor' strokeWidth='1.5' strokeLinecap='round' strokeLinejoin='round' />
                  </svg>
                ) : (
                  <span
                    className={`ml-auto w-3.5 h-3.5 rounded-full border-[1.5px] shrink-0 ${
                      isCurrent ? 'border-primary' : 'border-faint'
                    }`}
                  />
                )}
              </button>
            );
          })}
          <div className='mt-6 p-3.5 bg-secondary border border-primary/20 rounded-lg text-[11px] text-secondary-foreground leading-relaxed max-md:hidden'>
            <strong className='block mb-1 font-semibold'>How this works</strong>
            Your inputs feed directly into the Unexia multi-state life table engine. The AI will ingest evidence,
            compile a parameter cube, and generate a prospective impact projection.
          </div>
          {process.env.NODE_ENV === 'development' && (
            <select
              onChange={(e) => {
                const mock = MOCK_PROJECTS.find((m) => m.key === e.target.value);
                if (mock) {
                  reset(mock.create());
                  e.target.value = '';
                }
              }}
              defaultValue=''
              className='mt-3 w-full px-3 py-1.5 text-[11px] font-medium text-muted-foreground bg-transparent border border-dashed border-muted-foreground/30 rounded-md hover:bg-muted/50 transition-colors cursor-pointer max-md:hidden'
            >
              <option value='' disabled>
                Fill Mock Data…
              </option>
              {MOCK_PROJECTS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          )}
        </aside>

        {/* Main content */}
        <main className='min-w-0 space-y-5 pb-20'>
          <ActiveSection />

          {/* Simulation Results Card */}
          {showResults && simulationResult && (
            <div className='bg-card border border-border rounded-lg shadow-md overflow-hidden'>
              <div className='bg-primary/10 px-6 py-4 border-b border-border flex items-center justify-between'>
                <div>
                  <h3 className='text-lg font-semibold text-foreground'>Impact Calculation Results</h3>
                  <p className='text-sm text-muted-foreground'>Prospective impact projection</p>
                </div>
                <button
                  onClick={() => setShowResults(false)}
                  className='text-muted-foreground hover:text-foreground transition-colors'
                >
                  <svg className='w-5 h-5' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                    <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M6 18L18 6M6 6l12 12' />
                  </svg>
                </button>
              </div>
              <div className='p-6'>
                {/* Key Metrics Grid */}
                <div className='grid grid-cols-2 md:grid-cols-4 gap-4 mb-6'>
                  <div className='bg-green-50 dark:bg-green-950/30 rounded-lg p-4 text-center'>
                    <FormulaTooltip
                      title='How Total HLY is Calculated'
                      steps={getHlyFormula({
                        targetPopulation: simulationResult.parameters.target_population,
                        baselinePrevalence: simulationResult.parameters.baseline_prevalence,
                        efficacy: simulationResult.parameters.efficacy,
                        coverageRate: simulationResult.parameters.coverage_rate,
                        implementationFactor: simulationResult.parameters.implementation_factor,
                        disabilityWeight: simulationResult.parameters.disability_weight,
                        avgYearsWithDisease: 10, // Default estimate
                        horizonYears: simulationResult.parameters.horizon_years,
                        totalHly: simulationResult.total_hly_gained,
                      })}
                    >
                      <span className='text-2xl font-bold text-green-600'>
                        {formatNumber(simulationResult.total_hly_gained)}
                      </span>
                    </FormulaTooltip>
                    <div className='text-xs text-muted-foreground mt-1'>Total HLY Gained</div>
                  </div>
                  <div className='bg-blue-50 dark:bg-blue-950/30 rounded-lg p-4 text-center'>
                    <FormulaTooltip
                      title='How Dollar Value is Calculated'
                      steps={getDollarValueFormula({
                        totalHly: simulationResult.total_hly_gained,
                        vslyUsd: simulationResult.parameters.vsly_usd,
                        dollarValue: simulationResult.dollar_value,
                      })}
                    >
                      <span className='text-2xl font-bold text-blue-600'>
                        {formatCurrency(simulationResult.dollar_value)}
                      </span>
                    </FormulaTooltip>
                    <div className='text-xs text-muted-foreground mt-1'>Dollar Value</div>
                  </div>
                  <div className='bg-purple-50 dark:bg-purple-950/30 rounded-lg p-4 text-center'>
                    <FormulaTooltip
                      title='How Cost per HLY is Calculated'
                      steps={getCostPerHlyFormula({
                        budgetUsd: parseFloat(projectData.totalBudget || '1000000'),
                        totalHly: simulationResult.total_hly_gained,
                        costPerHly: simulationResult.cost_per_hly,
                      })}
                    >
                      <span className='text-2xl font-bold text-purple-600'>
                        {formatCurrency(simulationResult.cost_per_hly)}
                      </span>
                    </FormulaTooltip>
                    <div className='text-xs text-muted-foreground mt-1'>Cost per HLY</div>
                  </div>
                  <div className='bg-amber-50 dark:bg-amber-950/30 rounded-lg p-4 text-center'>
                    <FormulaTooltip
                      title='Cost-Effectiveness Verdict'
                      steps={[
                        {
                          label: 'Threshold Analysis',
                          formula: 'Compare cost_per_hly to thresholds',
                          calculation: `${formatCurrency(simulationResult.cost_per_hly)} vs thresholds`,
                          result: simulationResult.cost_per_hly < 100 ? '< $100 = Highly Cost-Effective' :
                                  simulationResult.cost_per_hly < 500 ? '$100-500 = Cost-Effective' :
                                  simulationResult.cost_per_hly < 1000 ? '$500-1000 = Moderate' : '> $1000 = Not Cost-Effective',
                        },
                      ]}
                    >
                      <span className={`text-lg font-bold ${getCostEffectivenessVerdict(simulationResult.cost_per_hly).color}`}>
                        {getCostEffectivenessVerdict(simulationResult.cost_per_hly).label}
                      </span>
                    </FormulaTooltip>
                    <div className='text-xs text-muted-foreground mt-1'>Verdict</div>
                  </div>
                </div>

                {/* Parameters Summary */}
                <div className='bg-muted/50 rounded-lg p-4 mb-4'>
                  <h4 className='text-sm font-semibold text-foreground mb-3'>Simulation Parameters</h4>
                  <div className='grid grid-cols-2 md:grid-cols-3 gap-3 text-sm'>
                    <div>
                      <span className='text-muted-foreground'>Target Population:</span>{' '}
                      <FormulaTooltip
                        title='Target Population'
                        showIcon={false}
                        steps={[{
                          label: 'Input Parameter',
                          formula: 'From project form (pop_size)',
                          calculation: 'User-defined target population',
                          result: simulationResult.parameters.target_population.toLocaleString(),
                        }]}
                      >
                        <span className='font-medium'>{simulationResult.parameters.target_population.toLocaleString()}</span>
                      </FormulaTooltip>
                    </div>
                    <div>
                      <span className='text-muted-foreground'>Baseline Prevalence:</span>{' '}
                      <FormulaTooltip
                        title='Baseline Prevalence'
                        showIcon={false}
                        steps={[{
                          label: 'Disease Prevalence',
                          formula: 'AI-estimated or user input',
                          calculation: `${(simulationResult.parameters.baseline_prevalence * 100).toFixed(2)}% of population affected`,
                          result: fPct(simulationResult.parameters.baseline_prevalence),
                        }]}
                      >
                        <span className='font-medium'>{(simulationResult.parameters.baseline_prevalence * 100).toFixed(1)}%</span>
                      </FormulaTooltip>
                    </div>
                    <div>
                      <span className='text-muted-foreground'>Efficacy:</span>{' '}
                      <FormulaTooltip
                        title='Intervention Efficacy'
                        showIcon={false}
                        steps={[{
                          label: 'Effect Size',
                          formula: 'Reduction in disease burden',
                          calculation: 'From evidence or user input',
                          result: fPct(simulationResult.parameters.efficacy),
                        }]}
                      >
                        <span className='font-medium'>{(simulationResult.parameters.efficacy * 100).toFixed(1)}%</span>
                      </FormulaTooltip>
                    </div>
                    <div>
                      <span className='text-muted-foreground'>Coverage Rate:</span>{' '}
                      <FormulaTooltip
                        title='Coverage Rate'
                        showIcon={false}
                        steps={[{
                          label: 'Population Coverage',
                          formula: 'pop_reached / pop_size',
                          calculation: `${parseInt(projectData.popReached || '0').toLocaleString()} / ${parseInt(projectData.popSize || '0').toLocaleString()}`,
                          result: fPct(simulationResult.parameters.coverage_rate),
                        }]}
                      >
                        <span className='font-medium'>{(simulationResult.parameters.coverage_rate * 100).toFixed(1)}%</span>
                      </FormulaTooltip>
                    </div>
                    <div>
                      <span className='text-muted-foreground'>Horizon:</span>{' '}
                      <FormulaTooltip
                        title='Time Horizon'
                        showIcon={false}
                        steps={[{
                          label: 'Projection Period',
                          formula: 'From project form',
                          calculation: 'Years to project impact',
                          result: `${simulationResult.parameters.horizon_years} years`,
                        }]}
                      >
                        <span className='font-medium'>{simulationResult.parameters.horizon_years} years</span>
                      </FormulaTooltip>
                    </div>
                    <div>
                      <span className='text-muted-foreground'>Cases/Year:</span>{' '}
                      <FormulaTooltip
                        title='Cases Prevented Per Year'
                        showIcon={false}
                        steps={getCasesPreventedFormula({
                          targetPopulation: simulationResult.parameters.target_population,
                          baselinePrevalence: simulationResult.parameters.baseline_prevalence,
                          adjustedEffect: simulationResult.parameters.adjusted_effect,
                          casesPreventedPerYear: simulationResult.cases_prevented_per_year,
                        })}
                      >
                        <span className='font-medium'>{formatNumber(simulationResult.cases_prevented_per_year)}</span>
                      </FormulaTooltip>
                    </div>
                  </div>
                </div>

                {/* Evidence Summary */}
                {simulationResult.evidence_summary && (
                  <div className='bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4'>
                    <h4 className='text-sm font-semibold text-blue-800 dark:text-blue-200 mb-2'>Evidence Summary</h4>
                    <p className='text-sm text-blue-700 dark:text-blue-300'>{simulationResult.evidence_summary}</p>
                  </div>
                )}

                {/* AI-Estimated Parameters with Values and Sources */}
                {simulationResult.field_provenance && Object.keys(simulationResult.field_provenance).length > 0 && (
                  <div className='bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-indigo-950/30 dark:to-blue-950/30 border border-indigo-200 dark:border-indigo-800 rounded-lg p-4 mt-4'>
                    <div className='flex items-center justify-between mb-4'>
                      <div className='flex items-center gap-2'>
                        <span className='text-lg'>🤖</span>
                        <h4 className='text-sm font-semibold text-indigo-800 dark:text-indigo-200'>AI-Estimated Parameters</h4>
                      </div>
                      {simulationResult.ai_estimation_metadata?.overall_confidence && (
                        <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                          simulationResult.ai_estimation_metadata.overall_confidence === 'high'
                            ? 'bg-green-100 text-green-800'
                            : simulationResult.ai_estimation_metadata.overall_confidence === 'medium'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                        }`}>
                          {simulationResult.ai_estimation_metadata.overall_confidence} confidence
                        </span>
                      )}
                    </div>

                    {/* Parameter Cards Grid */}
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
                      {Object.entries(simulationResult.field_provenance).map(([field, provenance]) => {
                        const value = simulationResult.field_values?.[field];
                        const confidence = simulationResult.field_confidence?.[field];
                        const reasoning = simulationResult.field_reasoning?.[field];
                        const sources = simulationResult.field_sources?.[field];
                        const needsReview = simulationResult.review_flags?.includes(field);

                        // Format value based on field type (camelCase keys)
                        const formatValue = (f: string, v: number | undefined) => {
                          if (v === undefined || v === null) return '—';
                          switch (f) {
                            case 'baselinePrevalence':
                            case 'incidenceRate':
                            case 'remissionRate':
                            case 'efficacy':
                              return `${(v * 100).toFixed(2)}%`;
                            case 'disabilityWeight':
                              return v.toFixed(3);
                            case 'vslyUsd':
                              return `$${v.toLocaleString()}`;
                            case 'averageYearsWithDisease':
                              return `${v.toFixed(1)} years`;
                            case 'mortalityRelativeRisk':
                              return `${v.toFixed(2)}x`;
                            default:
                              return v.toString();
                          }
                        };

                        const fieldLabels: Record<string, string> = {
                          baselinePrevalence: 'Baseline Prevalence',
                          disabilityWeight: 'Disability Weight',
                          vslyUsd: 'VSLY (USD)',
                          averageYearsWithDisease: 'Avg Years with Disease',
                          incidenceRate: 'Incidence Rate',
                          remissionRate: 'Remission Rate',
                          mortalityRelativeRisk: 'Mortality Risk',
                          efficacy: 'Intervention Efficacy',
                        };

                        return (
                          <div
                            key={field}
                            className={`bg-white dark:bg-gray-900 rounded-lg p-3 border ${
                              needsReview ? 'border-orange-300 dark:border-orange-700' : 'border-gray-200 dark:border-gray-700'
                            }`}
                          >
                            {/* Header: Field name + Value */}
                            <div className='flex items-start justify-between mb-2'>
                              <div className='flex items-center gap-1.5'>
                                <span className='text-xs font-semibold text-foreground'>
                                  {fieldLabels[field] || field}
                                </span>
                                {needsReview && (
                                  <span className='text-[8px] bg-orange-100 text-orange-700 px-1 py-0.5 rounded font-medium'>
                                    REVIEW
                                  </span>
                                )}
                              </div>
                              <span className='text-base font-bold text-foreground'>
                                {formatValue(field, value)}
                              </span>
                            </div>

                            {/* Tags: Source + Confidence */}
                            <div className='flex items-center gap-1.5 mb-2'>
                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                                provenance === 'ai_estimated' ? 'bg-blue-100 text-blue-800' :
                                provenance === 'gbd_api' ? 'bg-purple-100 text-purple-800' :
                                provenance === 'static_fallback' ? 'bg-gray-100 text-gray-800' :
                                'bg-gray-100 text-gray-600'
                              }`}>
                                {provenance === 'ai_estimated' ? 'AI Estimated' :
                                 provenance === 'gbd_api' ? 'GBD API' :
                                 provenance === 'static_fallback' ? 'Static Fallback' :
                                 provenance}
                              </span>
                              {confidence && (
                                <span className={`text-[9px] px-1.5 py-0.5 rounded border font-medium ${
                                  confidence === 'high' ? 'bg-green-50 text-green-700 border-green-200' :
                                  confidence === 'medium' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                                  'bg-red-50 text-red-700 border-red-200'
                                }`}>
                                  {confidence}
                                </span>
                              )}
                            </div>

                            {/* Reasoning */}
                            {reasoning && (
                              <p className='text-[10px] text-muted-foreground leading-relaxed mb-2 line-clamp-2'>
                                {reasoning}
                              </p>
                            )}

                            {/* Source URLs */}
                            {sources && sources.length > 0 && (
                              <div className='flex flex-wrap gap-1'>
                                {sources.map((source, idx) => (
                                  <span key={idx}>
                                    {source.url ? (
                                      <a
                                        href={source.url}
                                        target='_blank'
                                        rel='noopener noreferrer'
                                        className='text-[9px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded hover:bg-blue-100 transition-colors inline-flex items-center gap-0.5'
                                      >
                                        {source.name}
                                        <svg className='w-2 h-2' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                                          <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14' />
                                        </svg>
                                      </a>
                                    ) : (
                                      <span className='text-[9px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded'>
                                        {source.name}
                                      </span>
                                    )}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Model Info & Caveats */}
                    {simulationResult.ai_estimation_metadata && (
                      <div className='mt-4 pt-3 border-t border-indigo-200 dark:border-indigo-700'>
                        <div className='flex flex-wrap gap-4 text-[10px] text-indigo-700 dark:text-indigo-300 mb-2'>
                          {simulationResult.ai_estimation_metadata.model_used && (
                            <span><span className='font-medium'>Model:</span> {simulationResult.ai_estimation_metadata.model_used}</span>
                          )}
                          {simulationResult.ai_estimation_metadata.timestamp && (
                            <span><span className='font-medium'>Generated:</span> {new Date(simulationResult.ai_estimation_metadata.timestamp).toLocaleString()}</span>
                          )}
                        </div>
                        {simulationResult.ai_estimation_metadata.overall_caveats && simulationResult.ai_estimation_metadata.overall_caveats.length > 0 && (
                          <div className='text-[10px] text-indigo-600 dark:text-indigo-400'>
                            <span className='font-medium'>Caveats:</span>{' '}
                            {simulationResult.ai_estimation_metadata.overall_caveats.join('; ')}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Review Required Warning */}
                {simulationResult.requires_review && simulationResult.review_flags && simulationResult.review_flags.length > 0 && (
                  <div className='bg-orange-50 dark:bg-orange-950/20 border-2 border-orange-300 dark:border-orange-700 rounded-lg p-4 mt-4'>
                    <div className='flex items-start gap-3'>
                      <span className='text-xl'>⚠️</span>
                      <div>
                        <h4 className='text-sm font-bold text-orange-900 dark:text-orange-200 mb-1'>Expert Review Recommended</h4>
                        <p className='text-xs text-orange-700 dark:text-orange-300 mb-2'>
                          {simulationResult.review_flags.length} parameters have low/medium confidence and should be validated by a domain expert:
                        </p>
                        <div className='flex flex-wrap gap-1.5'>
                          {simulationResult.review_flags.map((field) => {
                            const fieldLabels: Record<string, string> = {
                              baselinePrevalence: 'Baseline Prevalence',
                              disabilityWeight: 'Disability Weight',
                              vslyUsd: 'VSLY (USD)',
                              averageYearsWithDisease: 'Avg Years with Disease',
                              incidenceRate: 'Incidence Rate',
                              remissionRate: 'Remission Rate',
                              mortalityRelativeRisk: 'Mortality Risk',
                              efficacy: 'Intervention Efficacy',
                            };
                            return (
                              <span key={field} className='text-[10px] bg-orange-100 text-orange-800 px-2 py-0.5 rounded-md border border-orange-300 font-medium'>
                                {fieldLabels[field] || field}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Submit & View Full Report */}
                <div className='mt-6 pt-4 border-t border-border flex justify-end'>
                  <Button onClick={onSubmit} className='gap-2'>
                    Submit & View Full Report
                    <svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                      <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M9 5l7 7-7 7' />
                    </svg>
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Error Display */}
          {simulationError && (
            <div className='bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg p-4'>
              <div className='flex items-start gap-3'>
                <svg className='w-5 h-5 text-red-600 shrink-0 mt-0.5' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                  <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z' />
                </svg>
                <div>
                  <h4 className='text-sm font-semibold text-red-800 dark:text-red-200'>Simulation Error</h4>
                  <p className='text-sm text-red-700 dark:text-red-300 mt-1'>{simulationError}</p>
                </div>
                <button
                  onClick={() => setSimulationError(null)}
                  className='ml-auto text-red-600 hover:text-red-800 transition-colors'
                >
                  <svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                    <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M6 18L18 6M6 6l12 12' />
                  </svg>
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Sticky bottom navigation bar */}
      <div className='sticky bottom-0 z-10 bg-background border-t border-border'>
        <div className='flex items-center justify-between gap-3 max-w-[1060px] mx-auto px-4 md:px-6 py-3'>
          {!isFirstStep ? (
            <Button variant='outline' onClick={prevStep} disabled={isLoadingAI}>
              &larr; Back
            </Button>
          ) : (
            <div />
          )}
          <Button variant='outline' onClick={onSave} disabled={isLoadingAI}>
            Save Draft
          </Button>
          <Button onClick={handleNext} disabled={(isLastStep && isCalculating) || isLoadingAI}>
            {isLoadingAI ? (
              <>
                <svg className='animate-spin -ml-1 mr-2 h-4 w-4' fill='none' viewBox='0 0 24 24'>
                  <circle className='opacity-25' cx='12' cy='12' r='10' stroke='currentColor' strokeWidth='4' />
                  <path className='opacity-75' fill='currentColor' d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z' />
                </svg>
                Loading AI Data...
              </>
            ) : isLastStep ? (
              isCalculating ? (
                <>
                  <svg className='animate-spin -ml-1 mr-2 h-4 w-4' fill='none' viewBox='0 0 24 24'>
                    <circle className='opacity-25' cx='12' cy='12' r='10' stroke='currentColor' strokeWidth='4' />
                    <path className='opacity-75' fill='currentColor' d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z' />
                  </svg>
                  Running Model...
                </>
              ) : (
                'Run Impact Model \u2192'
              )
            ) : (
              'Next \u2192'
            )}
          </Button>
        </div>
      </div>
    </>
  );
}
