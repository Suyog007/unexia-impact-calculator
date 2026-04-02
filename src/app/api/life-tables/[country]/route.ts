import { NextRequest, NextResponse } from 'next/server';
import {
  getLifeTable,
  getAgeDistribution,
  hasLifeTableData,
  getSupportedCountries,
  getAllMortalityRates,
  getLifeExpectancy,
  getBirthRate,
} from '@/lib/services/life-table-data';

type RouteParams = { params: Promise<{ country: string }> };

/**
 * GET /api/life-tables/[country]
 *
 * Returns life table data for a specific country including:
 * - Mortality rates by age
 * - Age distribution
 * - Life expectancy
 * - Birth rate
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { country } = await params;
    const countryCode = country.toUpperCase();

    // Get query parameters
    const searchParams = request.nextUrl.searchParams;

    // Check if country has explicit data
    const hasExplicitData = hasLifeTableData(countryCode);

    // If strict mode is requested and no data, return 404
    const strictMode = searchParams.get('strict') === 'true';
    if (!hasExplicitData && strictMode) {
      return NextResponse.json(
        {
          error: `Life table data not available for country: ${countryCode}`,
          supported_countries: getSupportedCountries(),
          hint: 'Remove ?strict=true to use generic fallback model',
        },
        { status: 404 }
      );
    }
    const sex = (searchParams.get('sex') || 'combined') as
      | 'male'
      | 'female'
      | 'combined';
    const includeDetails = searchParams.get('details') === 'true';

    // Get life table data
    const lifeTable = getLifeTable(countryCode);
    const mortalityRates = getAllMortalityRates(countryCode, sex);
    const ageDistribution = getAgeDistribution(countryCode);
    const lifeExpectancyAtBirth = getLifeExpectancy(countryCode, 0, sex);
    const birthRate = getBirthRate(countryCode);

    // Build response
    const response: Record<string, unknown> = {
      country: countryCode,
      country_name: lifeTable?.country_name ?? countryCode,
      has_explicit_data: hasExplicitData,
      data_source: hasExplicitData ? 'UN_WPP_2024' : 'generic_model',
      source: lifeTable?.source || 'UN WPP 2024',
      year: lifeTable?.year || 2024,
      sex,
      life_expectancy_at_birth: lifeExpectancyAtBirth,
      birth_rate_per_1000: birthRate,
      mortality_rates: mortalityRates,
      age_distribution: ageDistribution,
    };

    // Include full details if requested
    if (includeDetails && lifeTable) {
      response.full_life_table = lifeTable[sex];
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error('Life table API error:', error);
    return NextResponse.json(
      {
        error: `Failed to fetch life table data: ${error instanceof Error ? error.message : String(error)}`,
      },
      { status: 500 }
    );
  }
}
