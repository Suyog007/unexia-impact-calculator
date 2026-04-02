'use client';

/**
 * FieldWithSource Component
 *
 * An enhanced Field component that displays AI-estimated values
 * with inline collapsible source information.
 */

import { useState } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ChevronDown, ChevronUp, Sparkles, User, ExternalLink } from 'lucide-react';
import type { FieldEstimateUI } from '@/app/actions/ai-estimates';
import type { FieldProvenance } from '@/stores/project-store';

interface FieldWithSourceProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  estimate?: FieldEstimateUI | null;
  provenance?: FieldProvenance;
  required?: boolean;
  hint?: string;
  note?: string;
  error?: string;
  type?: 'text' | 'number';
  placeholder?: string;
  step?: string;
  min?: string;
  max?: string;
  className?: string;
}

function ConfidenceBadge({ confidence }: { confidence: 'high' | 'medium' | 'low' }) {
  const colors = {
    high: 'bg-green-100 text-green-700 border-green-200',
    medium: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    low: 'bg-red-100 text-red-700 border-red-200',
  };

  return (
    <span className={`text-[10px] px-1.5 py-0.5 rounded border ${colors[confidence]}`}>
      {confidence}
    </span>
  );
}

function ProvenanceBadge({ provenance }: { provenance: FieldProvenance }) {
  if (provenance === 'ai_estimated') {
    return (
      <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5 gap-1 bg-purple-100 text-purple-700 border-purple-200">
        <Sparkles className="w-3 h-3" />
        AI
      </Badge>
    );
  }
  if (provenance === 'user_override') {
    return (
      <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5 gap-1 bg-blue-100 text-blue-700 border-blue-200">
        <User className="w-3 h-3" />
        Custom
      </Badge>
    );
  }
  return null;
}

export function FieldWithSource({
  label,
  value,
  onChange,
  onBlur,
  estimate,
  provenance,
  required,
  hint,
  note,
  error,
  type = 'text',
  placeholder,
  step,
  min,
  max,
  className,
}: FieldWithSourceProps) {
  const [sourcesExpanded, setSourcesExpanded] = useState(false);

  const hasSources = estimate && estimate.sources && estimate.sources.length > 0;
  const showSourceSection = estimate && (hasSources || estimate.reasoning);

  // Check if user has overridden the AI value
  const aiValue = estimate?.value;
  const isOverridden = provenance === 'user_override' && aiValue !== undefined && String(aiValue) !== value;

  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ''}`}>
      {/* Label row with provenance badge */}
      <div className="flex items-center justify-between">
        <Label className="text-xs flex items-center gap-2">
          {label}
          {required && <span className="text-destructive ml-0.5">*</span>}
          {hint && (
            <span className="text-[10px] font-normal text-muted-foreground font-mono">
              {hint}
            </span>
          )}
        </Label>
        {provenance && <ProvenanceBadge provenance={provenance} />}
      </div>

      {/* Input field */}
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        step={step}
        min={min}
        max={max}
        className={isOverridden ? 'border-blue-300 bg-blue-50/50' : ''}
      />

      {/* Error message */}
      {error && (
        <span className="text-[11px] text-destructive leading-snug">{error}</span>
      )}

      {/* Note (when no error) */}
      {!error && note && (
        <span className="text-[11px] text-muted-foreground leading-snug">{note}</span>
      )}

      {/* AI original value (if overridden) */}
      {isOverridden && aiValue !== undefined && (
        <div className="text-[11px] text-muted-foreground flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-purple-500" />
          AI suggested: {aiValue}
        </div>
      )}

      {/* Collapsible sources section */}
      {showSourceSection && (
        <div className="mt-1">
          <button
            type="button"
            onClick={() => setSourcesExpanded(!sourcesExpanded)}
            className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
          >
            {sourcesExpanded ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
            Sources
            {estimate?.confidence && (
              <ConfidenceBadge confidence={estimate.confidence} />
            )}
          </button>

          {sourcesExpanded && (
            <div className="mt-2 p-2 bg-muted/50 rounded-md text-[11px] space-y-2">
              {/* Reasoning */}
              {estimate?.reasoning && (
                <p className="text-muted-foreground leading-relaxed">
                  {estimate.reasoning}
                </p>
              )}

              {/* Sources list */}
              {hasSources && (
                <ul className="space-y-1">
                  {estimate.sources.map((source, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-purple-500 mt-0.5">•</span>
                      <span>
                        {source.name}
                        {source.url && (
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 text-primary hover:underline ml-1"
                          >
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                        {source.type && (
                          <span className="text-muted-foreground ml-1">
                            ({source.type})
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
