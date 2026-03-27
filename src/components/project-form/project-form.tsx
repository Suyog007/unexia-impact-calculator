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

import { SectionIdentity } from './sections/section-identity';
import { SectionPopulation } from './sections/section-population';
import { SectionIntervention } from './sections/section-intervention';
import { SectionEvidence } from './sections/section-evidence';
import { SectionTimeline } from './sections/section-timeline';
import { SectionBudget } from './sections/section-budget';
import { SectionMilestones } from './sections/section-milestones';
import { SectionModelPreview } from './sections/section-model-preview';
import { SectionIndicators } from './sections/section-indicators';

interface ProjectFormProps {
  onSave: () => void;
  onSubmit: () => void;
  projectId?: string; // For existing projects
}

const SECTION_COMPONENTS = [
  SectionIdentity,
  SectionPopulation,
  SectionIntervention,
  SectionEvidence,
  SectionTimeline,
  SectionBudget,
  SectionMilestones,
  SectionModelPreview,
  SectionIndicators,
];

export function ProjectForm({ onSave, onSubmit, projectId }: ProjectFormProps) {
  const currentStep = useProjectStore((s) => s.currentStep);
  const completedSteps = useProjectStore((s) => s.completedSteps);
  const goToStep = useProjectStore((s) => s.goToStep);
  const nextStep = useProjectStore((s) => s.nextStep);
  const prevStep = useProjectStore((s) => s.prevStep);
  const validateAll = useProjectStore((s) => s.validateAll);
  const reset = useProjectStore((s) => s.reset);
  const projectData = useProjectStore((s) => s.data);

  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [simulationError, setSimulationError] = useState<string | null>(null);
  const [showResults, setShowResults] = useState(false);

  const isLastStep = currentStep === TOTAL_STEPS;
  const isFirstStep = currentStep === 1;
  const ActiveSection = SECTION_COMPONENTS[currentStep - 1];

  // Use projectId from props or from project data
  const effectiveProjectId = projectId || projectData.id;

  const handleNext = () => {
    if (isLastStep) {
      if (validateAll()) onSubmit();
    } else {
      nextStep();
    }
  };

  const handleCalculateImpact = async () => {
    if (!effectiveProjectId) {
      setSimulationError('Please save the project first before calculating impact.');
      return;
    }

    setIsCalculating(true);
    setSimulationError(null);

    try {
      const result = await runSimulation(effectiveProjectId);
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

            return (
              <button
                key={sec.id}
                type='button'
                disabled={!isReachable}
                onClick={() => isReachable && goToStep(step)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-md transition-all duration-150 mb-0.5 w-full text-left ${
                  isCurrent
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
                    <div className='text-2xl font-bold text-green-600'>
                      {formatNumber(simulationResult.total_hly_gained)}
                    </div>
                    <div className='text-xs text-muted-foreground mt-1'>Total HLY Gained</div>
                  </div>
                  <div className='bg-blue-50 dark:bg-blue-950/30 rounded-lg p-4 text-center'>
                    <div className='text-2xl font-bold text-blue-600'>
                      {formatCurrency(simulationResult.dollar_value)}
                    </div>
                    <div className='text-xs text-muted-foreground mt-1'>Dollar Value</div>
                  </div>
                  <div className='bg-purple-50 dark:bg-purple-950/30 rounded-lg p-4 text-center'>
                    <div className='text-2xl font-bold text-purple-600'>
                      {formatCurrency(simulationResult.cost_per_hly)}
                    </div>
                    <div className='text-xs text-muted-foreground mt-1'>Cost per HLY</div>
                  </div>
                  <div className='bg-amber-50 dark:bg-amber-950/30 rounded-lg p-4 text-center'>
                    <div className={`text-lg font-bold ${getCostEffectivenessVerdict(simulationResult.cost_per_hly).color}`}>
                      {getCostEffectivenessVerdict(simulationResult.cost_per_hly).label}
                    </div>
                    <div className='text-xs text-muted-foreground mt-1'>Verdict</div>
                  </div>
                </div>

                {/* Parameters Summary */}
                <div className='bg-muted/50 rounded-lg p-4 mb-4'>
                  <h4 className='text-sm font-semibold text-foreground mb-3'>Simulation Parameters</h4>
                  <div className='grid grid-cols-2 md:grid-cols-3 gap-3 text-sm'>
                    <div>
                      <span className='text-muted-foreground'>Target Population:</span>{' '}
                      <span className='font-medium'>{simulationResult.parameters.target_population.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className='text-muted-foreground'>Baseline Prevalence:</span>{' '}
                      <span className='font-medium'>{(simulationResult.parameters.baseline_prevalence * 100).toFixed(1)}%</span>
                    </div>
                    <div>
                      <span className='text-muted-foreground'>Efficacy:</span>{' '}
                      <span className='font-medium'>{(simulationResult.parameters.efficacy * 100).toFixed(1)}%</span>
                    </div>
                    <div>
                      <span className='text-muted-foreground'>Coverage Rate:</span>{' '}
                      <span className='font-medium'>{(simulationResult.parameters.coverage_rate * 100).toFixed(1)}%</span>
                    </div>
                    <div>
                      <span className='text-muted-foreground'>Horizon:</span>{' '}
                      <span className='font-medium'>{simulationResult.parameters.horizon_years} years</span>
                    </div>
                    <div>
                      <span className='text-muted-foreground'>Cases/Year:</span>{' '}
                      <span className='font-medium'>{formatNumber(simulationResult.cases_prevented_per_year)}</span>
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
            <Button variant='outline' onClick={prevStep}>
              &larr; Back
            </Button>
          ) : (
            <div />
          )}
          <div className='flex items-center gap-2'>
            <Button variant='outline' onClick={onSave}>
              Save Draft
            </Button>
            <Button
              variant='secondary'
              onClick={handleCalculateImpact}
              disabled={isCalculating}
              className='bg-green-600 hover:bg-green-700 text-white'
            >
              {isCalculating ? (
                <>
                  <svg className='animate-spin -ml-1 mr-2 h-4 w-4' fill='none' viewBox='0 0 24 24'>
                    <circle className='opacity-25' cx='12' cy='12' r='10' stroke='currentColor' strokeWidth='4' />
                    <path className='opacity-75' fill='currentColor' d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z' />
                  </svg>
                  Calculating...
                </>
              ) : (
                'Calculate Impact'
              )}
            </Button>
          </div>
          <Button onClick={handleNext}>{isLastStep ? 'Run Impact Model \u2192' : 'Next \u2192'}</Button>
        </div>
      </div>
    </>
  );
}
