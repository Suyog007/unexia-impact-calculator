import { NextResponse } from 'next/server';
import { getSupportedCountries, getSupportedInterventions } from '@/lib/services/data-service';

export async function GET() {
  const countries = getSupportedCountries();
  const interventions = getSupportedInterventions();

  return NextResponse.json({
    countries,
    intervention_types: interventions,
  });
}
