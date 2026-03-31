/**
 * AI-powered evidence search service for intervention effectiveness.
 */

import OpenAI from 'openai';

export interface EvidenceSource {
  source: string;
  finding: string;
  efficacyContribution: number;
}

export interface EvidenceResult {
  efficacyEstimate: number;
  confidence: 'high' | 'medium' | 'low';
  summary: string;
  sources: EvidenceSource[];
  rawResponse?: string | null;
}

// System prompt for evidence search
const EVIDENCE_SEARCH_SYSTEM_PROMPT = `You are a health economics expert specializing in analyzing intervention effectiveness.

Your task is to estimate the efficacy of health interventions based on your knowledge of:
- WHO MPOWER reports for tobacco control
- WHO SHAKE for salt reduction
- Cochrane systematic reviews
- Published meta-analyses
- WHO Best Buy interventions

When analyzing an intervention, you should:
1. Consider the specific intervention type and target disease
2. Reference known evidence from authoritative sources
3. Provide a conservative efficacy estimate (as a decimal, e.g., 0.10 for 10%)
4. Rate your confidence (high/medium/low) based on evidence quality
5. Cite specific sources when possible

IMPORTANT: Always provide your response as valid JSON with this exact structure:
{
    "efficacy_estimate": 0.10,
    "confidence": "medium",
    "summary": "Brief summary of the evidence...",
    "sources": [
        {
            "source": "WHO MPOWER 2021",
            "finding": "10% price increase reduces consumption by 4%",
            "efficacy_contribution": 0.04
        }
    ]
}`;

// Default efficacy by intervention type
const DEFAULT_EFFICACY: Record<string, number> = {
  tobacco_tax: 0.1,
  salt_reduction: 0.08,
  screening: 0.15,
  behavior_change: 0.05,
  vaccination: 0.8,
  treatment: 0.25,
};

export async function searchEvidence(
  interventionType: string,
  disease: string,
  country: string,
  interventionDetails?: string
): Promise<EvidenceResult> {
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  const prompt = buildPrompt(interventionType, disease, country, interventionDetails);

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini', // fast preset
      messages: [
        { role: 'system', content: EVIDENCE_SEARCH_SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
      max_tokens: 1024,
      temperature: 0.3, // Lower temperature for more consistent results
    });

    const content = response.choices[0]?.message?.content || '';
    const result = parseResponse(content);
    result.rawResponse = content;

    console.log(
      `Evidence search complete: efficacy=${result.efficacyEstimate}, ` +
        `confidence=${result.confidence}`
    );

    return result;
  } catch (error) {
    console.error('Evidence search failed:', error);
    return getDefaultResult(interventionType, disease);
  }
}

function buildPrompt(
  interventionType: string,
  disease: string,
  country: string,
  interventionDetails?: string
): string {
  let prompt = `Please analyze the following health intervention and estimate its efficacy:

Intervention Type: ${interventionType}
Target Disease/Condition: ${disease}
Country/Region: ${country}
`;

  if (interventionDetails) {
    prompt += `Additional Details: ${interventionDetails}\n`;
  }

  prompt += `
Based on available evidence from WHO reports, systematic reviews, and published studies,
please estimate the efficacy of this intervention in reducing disease incidence or mortality.

Provide your response as JSON with efficacy_estimate (0-1), confidence level, summary, and sources.
`;

  return prompt;
}

function parseResponse(content: string): EvidenceResult {
  try {
    // Try to extract JSON from the response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const data = JSON.parse(jsonMatch[0]) as Record<string, unknown>;

      // Validate efficacy estimate
      let efficacy = Number(data.efficacy_estimate) || 0.1;
      efficacy = Math.max(0.01, Math.min(0.5, efficacy)); // Clamp to reasonable range

      const rawSources = (data.sources as Record<string, unknown>[]) || [];
      const sources: EvidenceSource[] = rawSources.map((s) => ({
        source: (s.source as string) || '',
        finding: (s.finding as string) || '',
        efficacyContribution: Number(s.efficacy_contribution) || 0,
      }));

      return {
        efficacyEstimate: efficacy,
        confidence: (data.confidence as 'high' | 'medium' | 'low') || 'medium',
        summary: (data.summary as string) || 'Evidence analysis complete.',
        sources,
      };
    }
  } catch (error) {
    console.warn('Failed to parse LLM response as JSON:', error);
  }

  // If parsing fails, try to extract key values from text
  return parseTextResponse(content);
}

function parseTextResponse(content: string): EvidenceResult {
  // Look for percentage patterns
  const efficacyMatch = content.match(/(\d+(?:\.\d+)?)\s*%/);
  let efficacy = 0.1; // Default

  if (efficacyMatch) {
    efficacy = parseFloat(efficacyMatch[1]) / 100;
    efficacy = Math.max(0.01, Math.min(0.5, efficacy));
  }

  // Determine confidence from keywords
  const contentLower = content.toLowerCase();
  let confidence: 'high' | 'medium' | 'low' = 'medium';

  if (['strong evidence', 'high quality', 'meta-analysis'].some((w) => contentLower.includes(w))) {
    confidence = 'high';
  } else if (
    ['limited evidence', 'few studies', 'uncertain'].some((w) => contentLower.includes(w))
  ) {
    confidence = 'low';
  }

  return {
    efficacyEstimate: efficacy,
    confidence,
    summary: content.length > 500 ? content.substring(0, 500) : content,
    sources: [],
  };
}

function getDefaultResult(interventionType: string, disease: string): EvidenceResult {
  const interventionKey = interventionType.toLowerCase().replace(/\s+/g, '_');
  const efficacy = DEFAULT_EFFICACY[interventionKey] ?? 0.08;

  return {
    efficacyEstimate: efficacy,
    confidence: 'low',
    summary:
      `Using default efficacy estimate of ${(efficacy * 100).toFixed(0)}% for ` +
      `${interventionType} targeting ${disease}. ` +
      `AI evidence search was unavailable. Please verify with literature.`,
    sources: [
      {
        source: 'Default estimate',
        finding: 'Conservative default based on intervention type',
        efficacyContribution: efficacy,
      },
    ],
  };
}
