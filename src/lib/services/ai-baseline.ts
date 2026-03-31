/**
 * AI-powered baseline data estimation service for epidemiological parameters.
 */

import OpenAI from 'openai';
import {
  DataProvenance,
  FieldEstimate,
  SourceReference,
  AIEstimationResult,
  PARAMETER_BOUNDS,
  PARAMETER_DEFAULTS,
} from './provenance';

// System prompt for baseline data estimation
const BASELINE_ESTIMATION_SYSTEM_PROMPT = `You are an expert epidemiologist and health economist with deep knowledge of global health data sources.

**PRIMARY SOURCES (in order of preference):**
1. WHO data and reports (preferred for population health metrics)
2. Country-specific national health surveys (e.g., STEPwise surveys, DHS)
3. IHME Global Burden of Disease (GBD) Study (use with caution - prefer WHO when available)
4. Cochrane Systematic Reviews
5. Published meta-analyses in peer-reviewed journals

**IMPORTANT SOURCE GUIDANCE:**
- For population-level prevalence: Prefer WHO NCD Country Profiles or national surveys over IHME/GBD
- For disability weights: GBD disability weights are acceptable as these are standardized
- For VSLY: Use country GDP per capita × 2-4 multiplier as standard approach
- For incidence/remission: Prefer WHO or national registry data when available

**YOUR TASK:**
Estimate baseline epidemiological parameters for health impact modeling. For each parameter:
1. Provide a point estimate within valid bounds
2. Rate your confidence (high/medium/low) based on evidence quality
3. Cite specific sources with publication years
4. Note any caveats, limitations, or context-specific considerations
5. Indicate if values should be reviewed by a domain expert

**PARAMETER DEFINITIONS AND VALID RANGES:**
- baseline_prevalence: Proportion of population with the condition (0.001 to 0.80)
- disability_weight: Health loss weight, 0=perfect health, 1=death equivalent (0.01 to 0.95)
- incidence_rate: Annual rate of new cases per person-year (0.0001 to 0.20)
- remission_rate: Annual rate of recovery/remission per person-year (0.0 to 0.50)
- mortality_relative_risk: Relative risk of death vs general population, 1.0=same risk (1.0 to 10.0)
- average_years_with_disease: Expected duration living with condition (1.0 to 50.0 years)
- vsly_usd: Value of Statistical Life Year in USD (5000 to 500000)

**OUTPUT FORMAT:**
Return ONLY valid JSON with this exact structure:
{
    "baseline_prevalence": {
        "value": <number>,
        "confidence": "high|medium|low",
        "reasoning": "<explain your estimate with specific data sources>",
        "sources": [
            {"name": "<source name with year>", "url": "<URL if known, or null>", "type": "who|gbd|survey|study|report"}
        ],
        "caveats": ["<any limitations>"],
        "requires_review": true|false
    },
    "disability_weight": { ... },
    "incidence_rate": { ... },
    "remission_rate": { ... },
    "mortality_relative_risk": { ... },
    "average_years_with_disease": { ... },
    "vsly_usd": { ... },
    "overall_assessment": {
        "confidence": "high|medium|low",
        "caveats": ["<overall limitations>"],
        "recommendations": ["<suggestions for validation>"]
    }
}

**CRITICAL RULES:**
1. Be CONSERVATIVE - when uncertain, use estimates that will not overstate intervention impact
2. NEVER fabricate sources - only cite actual publications you know exist
3. If data is truly unavailable, say so and provide regional/global defaults with clear caveats
4. For low-confidence estimates, always set requires_review=true
5. Include at least one caveat for any estimate with confidence < "high"
6. Cite publication years in sources when known`;

interface EstimationOptions {
  interventionType?: string;
  interventionDetails?: string;
  existingData?: Record<string, unknown>;
}

function parseSourceReference(data: unknown): SourceReference {
  if (typeof data === 'string') {
    return { name: data };
  }
  const obj = data as Record<string, unknown>;
  return {
    name: (obj.name as string) || 'Unknown',
    url: obj.url as string | null,
    type: obj.type as string | null,
  };
}

function createDefaultFieldEstimate(fieldName: string): FieldEstimate {
  return {
    value: PARAMETER_DEFAULTS[fieldName] ?? 0,
    provenance: DataProvenance.DEFAULT,
    confidence: 'low',
    reasoning: 'Using conservative default - AI estimation failed to provide value',
    sources: [],
    caveats: ['Default value - requires validation with authoritative sources'],
    bounds: PARAMETER_BOUNDS[fieldName] ?? null,
    requiresReview: true,
  };
}

function clampValue(value: number, bounds: [number, number]): number {
  const [lower, upper] = bounds;
  return Math.max(lower, Math.min(upper, value));
}

export async function estimateBaselineData(
  country: string,
  disease: string,
  options: EstimationOptions = {}
): Promise<AIEstimationResult> {
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  const prompt = buildEstimationPrompt(country, disease, options);

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o', // balanced preset
      messages: [
        { role: 'system', content: BASELINE_ESTIMATION_SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
      max_tokens: 2048,
      temperature: 0.2, // Low temperature for consistency
    });

    const content = response.choices[0]?.message?.content || '';
    const result = parseEstimationResponse(content, country, disease);
    result.rawLlmResponse = content;
    result.modelUsed = 'gpt-4o';
    result.interventionContext = options.interventionDetails ?? null;

    // Apply conservative bounds validation
    validateAndClampBounds(result);

    // Flag low-confidence estimates for review
    flagForReview(result);

    console.log(
      `AI baseline estimation complete for ${country}/${disease}: ` +
        `confidence=${result.overallConfidence}`
    );

    return result;
  } catch (error) {
    console.error('Baseline estimation failed:', error);
    return getDefaultEstimates(country, disease);
  }
}

function buildEstimationPrompt(
  country: string,
  disease: string,
  options: EstimationOptions
): string {
  let prompt = `Please estimate baseline epidemiological parameters for:

Country: ${country}
Disease/Condition: ${disease}
`;

  if (options.interventionType) {
    prompt += `Intervention Type: ${options.interventionType}\n`;
  }
  if (options.interventionDetails) {
    prompt += `Intervention Context: ${options.interventionDetails}\n`;
  }

  if (options.existingData) {
    prompt += '\nExisting data (you may use these as reference but still provide your estimates):\n';
    for (const [key, value] of Object.entries(options.existingData)) {
      if (value !== null && value !== undefined) {
        prompt += `- ${key}: ${value}\n`;
      }
    }
  }

  prompt += `
Please provide estimates for ALL seven parameters listed in the system prompt.
Use the most current authoritative sources available, with preference for WHO data.
Focus on country-specific data where available, falling back to regional or global estimates when necessary.

Ensure your response is valid JSON matching the exact structure specified.
`;

  return prompt;
}

function parseEstimationResponse(
  content: string,
  country: string,
  disease: string
): AIEstimationResult {
  try {
    // Extract JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const data = JSON.parse(jsonMatch[0]) as Record<string, unknown>;

      // Parse each field
      const fieldNames = [
        'baseline_prevalence',
        'disability_weight',
        'incidence_rate',
        'remission_rate',
        'mortality_relative_risk',
        'average_years_with_disease',
        'vsly_usd',
      ];

      const camelCaseNames: Record<string, keyof AIEstimationResult> = {
        baseline_prevalence: 'baselinePrevalence',
        disability_weight: 'disabilityWeight',
        incidence_rate: 'incidenceRate',
        remission_rate: 'remissionRate',
        mortality_relative_risk: 'mortalityRelativeRisk',
        average_years_with_disease: 'averageYearsWithDisease',
        vsly_usd: 'vslyUsd',
      };

      const fields: Partial<AIEstimationResult> = {};

      for (const fieldName of fieldNames) {
        const camelName = camelCaseNames[fieldName];
        const fieldData = data[fieldName] as Record<string, unknown> | undefined;

        if (fieldData && typeof fieldData === 'object') {
          const rawSources = (fieldData.sources as unknown[]) || [];
          const sources = rawSources.map(parseSourceReference);

          (fields as Record<string, FieldEstimate>)[camelName] = {
            value: Number(fieldData.value) || PARAMETER_DEFAULTS[camelName] || 0,
            provenance: DataProvenance.AI_ESTIMATED,
            confidence: (fieldData.confidence as 'high' | 'medium' | 'low') || 'low',
            reasoning: fieldData.reasoning as string | undefined,
            sources,
            caveats: (fieldData.caveats as string[]) || [],
            bounds: PARAMETER_BOUNDS[camelName] ?? null,
            requiresReview: (fieldData.requires_review as boolean) || false,
          };
        } else {
          (fields as Record<string, FieldEstimate>)[camelName] =
            createDefaultFieldEstimate(camelName);
        }
      }

      // Parse overall assessment
      const overall = (data.overall_assessment as Record<string, unknown>) || {};

      return {
        baselinePrevalence: fields.baselinePrevalence!,
        disabilityWeight: fields.disabilityWeight!,
        incidenceRate: fields.incidenceRate!,
        remissionRate: fields.remissionRate!,
        mortalityRelativeRisk: fields.mortalityRelativeRisk!,
        averageYearsWithDisease: fields.averageYearsWithDisease!,
        vslyUsd: fields.vslyUsd!,
        country,
        disease,
        interventionContext: null,
        rawLlmResponse: null,
        modelUsed: null,
        timestamp: new Date().toISOString(),
        overallConfidence: (overall.confidence as 'high' | 'medium' | 'low') || 'medium',
        overallCaveats: (overall.caveats as string[]) || [],
        recommendations: (overall.recommendations as string[]) || [],
      };
    }
  } catch (error) {
    console.warn('Failed to parse AI response:', error);
  }

  return getDefaultEstimates(country, disease);
}

function validateAndClampBounds(result: AIEstimationResult): void {
  const fieldNames = [
    'baselinePrevalence',
    'disabilityWeight',
    'incidenceRate',
    'remissionRate',
    'mortalityRelativeRisk',
    'averageYearsWithDisease',
    'vslyUsd',
  ] as const;

  for (const fieldName of fieldNames) {
    const estimate = result[fieldName];
    const bounds = PARAMETER_BOUNDS[fieldName];

    if (bounds) {
      const [lower, upper] = bounds;
      if (estimate.value < lower || estimate.value > upper) {
        const original = estimate.value;
        estimate.value = clampValue(estimate.value, bounds);
        estimate.caveats.push(
          `Value clamped from ${original.toFixed(4)} to ${estimate.value.toFixed(4)} ` +
            `(valid range: ${lower}-${upper})`
        );
        estimate.requiresReview = true;
        console.warn(
          `Clamped ${fieldName} from ${original} to ${estimate.value} (bounds: ${lower}-${upper})`
        );
      }
    }
  }
}

function flagForReview(result: AIEstimationResult): void {
  const fieldNames = [
    'baselinePrevalence',
    'disabilityWeight',
    'incidenceRate',
    'remissionRate',
    'mortalityRelativeRisk',
    'averageYearsWithDisease',
    'vslyUsd',
  ] as const;

  for (const fieldName of fieldNames) {
    const estimate = result[fieldName];

    // Flag if confidence is low
    if (estimate.confidence === 'low') {
      estimate.requiresReview = true;
    }

    // Flag if no sources cited
    if (!estimate.sources || estimate.sources.length === 0) {
      estimate.requiresReview = true;
      if (!estimate.caveats.includes('No specific sources cited')) {
        estimate.caveats.push('No specific sources cited');
      }
    }
  }
}

function getDefaultEstimates(country: string, disease: string): AIEstimationResult {
  console.warn(`Using default estimates for ${country}/${disease} - AI estimation failed`);

  return {
    baselinePrevalence: createDefaultFieldEstimate('baselinePrevalence'),
    disabilityWeight: createDefaultFieldEstimate('disabilityWeight'),
    incidenceRate: createDefaultFieldEstimate('incidenceRate'),
    remissionRate: createDefaultFieldEstimate('remissionRate'),
    mortalityRelativeRisk: createDefaultFieldEstimate('mortalityRelativeRisk'),
    averageYearsWithDisease: createDefaultFieldEstimate('averageYearsWithDisease'),
    vslyUsd: createDefaultFieldEstimate('vslyUsd'),
    country,
    disease,
    interventionContext: null,
    rawLlmResponse: null,
    modelUsed: null,
    timestamp: new Date().toISOString(),
    overallConfidence: 'low',
    overallCaveats: ['AI estimation failed - using conservative defaults'],
    recommendations: ['All values require validation with authoritative data sources'],
  };
}
