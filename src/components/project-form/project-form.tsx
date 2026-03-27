'use client';

import { TopBar } from '@/components/shared/top-bar';
import { NAV_SECTIONS } from '@/lib/constants';
import { MOCK_PROJECTS } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { TOTAL_STEPS } from '@/stores/project-store';
import { useProjectStore } from './project-provider';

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

export function ProjectForm({ onSave, onSubmit }: ProjectFormProps) {
  const currentStep = useProjectStore((s) => s.currentStep);
  const completedSteps = useProjectStore((s) => s.completedSteps);
  const goToStep = useProjectStore((s) => s.goToStep);
  const nextStep = useProjectStore((s) => s.nextStep);
  const prevStep = useProjectStore((s) => s.prevStep);
  const validateAll = useProjectStore((s) => s.validateAll);
  const reset = useProjectStore((s) => s.reset);

  const isLastStep = currentStep === TOTAL_STEPS;
  const isFirstStep = currentStep === 1;
  const ActiveSection = SECTION_COMPONENTS[currentStep - 1];

  const handleNext = () => {
    if (isLastStep) {
      if (validateAll()) onSubmit();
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
          <Button variant='outline' onClick={onSave}>
            Save Draft
          </Button>
          <Button onClick={handleNext}>{isLastStep ? 'Run Impact Model \u2192' : 'Next \u2192'}</Button>
        </div>
      </div>
    </>
  );
}
