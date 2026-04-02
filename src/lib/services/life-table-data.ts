/**
 * Life Table Data Service
 *
 * Provides access to UN WPP life table data for multi-state
 * cohort simulation models.
 */

import {
  CountryLifeTable,
  LifeTableEntry,
  SUPPORTED_COUNTRIES,
  COUNTRY_NAMES,
  UN_WPP_DATA,
} from '@/lib/data/life-tables';
import { AGE_DISTRIBUTIONS } from '@/lib/data/life-tables/un-wpp-2024';

export type Sex = 'male' | 'female' | 'combined';

/**
 * Get complete life table for a country
 */
export function getLifeTable(
  country: string,
  year?: number
): CountryLifeTable | null {
  const data = UN_WPP_DATA[country.toUpperCase()];

  if (!data) {
    console.warn(
      `Life table not found for country: ${country}. Using global fallback.`
    );
    return null;
  }

  return data;
}

/**
 * Get mortality rate (qx) for a specific age
 */
export function getMortalityRate(
  country: string,
  age: number,
  sex: Sex = 'combined'
): number {
  const lifeTable = getLifeTable(country);

  if (!lifeTable) {
    // Fallback: use a generic mortality curve
    return getGenericMortalityRate(age);
  }

  const entries = lifeTable[sex];
  const ageIndex = Math.min(Math.max(0, Math.floor(age)), entries.length - 1);

  return entries[ageIndex].mortality_rate;
}

/**
 * Get survival rate (px) for a specific age
 */
export function getSurvivalRate(
  country: string,
  age: number,
  sex: Sex = 'combined'
): number {
  return 1 - getMortalityRate(country, age, sex);
}

/**
 * Get life expectancy at a specific age
 */
export function getLifeExpectancy(
  country: string,
  age: number,
  sex: Sex = 'combined'
): number {
  const lifeTable = getLifeTable(country);

  if (!lifeTable) {
    // Fallback: simple calculation
    return Math.max(0, 75 - age);
  }

  const entries = lifeTable[sex];
  const ageIndex = Math.min(Math.max(0, Math.floor(age)), entries.length - 1);

  return entries[ageIndex].life_expectancy ?? Math.max(0, 80 - age);
}

/**
 * Get age distribution for a country (proportion at each age 0-99)
 */
export function getAgeDistribution(country: string): number[] {
  const data = AGE_DISTRIBUTIONS[country.toUpperCase()];

  if (!data) {
    console.warn(
      `Age distribution not found for country: ${country}. Using uniform distribution.`
    );
    // Uniform distribution as fallback
    return new Array(100).fill(0.01);
  }

  return data.distribution;
}

/**
 * Get total population for a country
 */
export function getTotalPopulation(country: string): number {
  const data = AGE_DISTRIBUTIONS[country.toUpperCase()];
  return data?.total_population ?? 50000000; // default 50M
}

/**
 * Check if a country has life table data
 */
export function hasLifeTableData(country: string): boolean {
  return UN_WPP_DATA[country.toUpperCase()] !== undefined;
}

/**
 * Get list of all supported countries
 */
export function getSupportedCountries(): Array<{
  code: string;
  name: string;
}> {
  return SUPPORTED_COUNTRIES.map((code) => ({
    code,
    name: COUNTRY_NAMES[code],
  }));
}

/**
 * Get mortality rates for all ages in a country
 */
export function getAllMortalityRates(
  country: string,
  sex: Sex = 'combined'
): number[] {
  const lifeTable = getLifeTable(country);

  if (!lifeTable) {
    // Generate generic rates
    return Array.from({ length: 100 }, (_, age) =>
      getGenericMortalityRate(age)
    );
  }

  return lifeTable[sex].map((entry) => entry.mortality_rate);
}

/**
 * Get all life table entries for a country
 */
export function getLifeTableEntries(
  country: string,
  sex: Sex = 'combined'
): LifeTableEntry[] {
  const lifeTable = getLifeTable(country);

  if (!lifeTable) {
    // Generate generic entries
    return Array.from({ length: 100 }, (_, age) => ({
      age,
      mortality_rate: getGenericMortalityRate(age),
      survival_rate: 1 - getGenericMortalityRate(age),
      life_expectancy: Math.max(0, 75 - age),
    }));
  }

  return lifeTable[sex];
}

/**
 * Generic mortality rate fallback (Gompertz-Makeham model approximation)
 */
function getGenericMortalityRate(age: number): number {
  // Simplified Gompertz-Makeham: μ(x) = A + B * e^(Cx)
  // Using approximate values for a developing country
  const A = 0.0003; // age-independent component
  const B = 0.00003; // base mortality
  const C = 0.085; // aging rate

  if (age === 0) {
    return 0.03; // infant mortality ~3%
  }
  if (age < 5) {
    return 0.005; // under-5 mortality
  }

  const qx = A + B * Math.exp(C * age);
  return Math.min(qx, 0.95); // cap at 95%
}

/**
 * Calculate years of life remaining from a cohort perspective
 */
export function calculateYearsRemaining(
  country: string,
  startAge: number,
  endAge: number = 100,
  sex: Sex = 'combined'
): number {
  let years = 0;
  let survival = 1;

  for (let age = startAge; age < endAge; age++) {
    const qx = getMortalityRate(country, age, sex);
    survival *= 1 - qx;
    years += survival;
  }

  return years;
}

/**
 * Get birth rate for a country (crude births per 1000 per year)
 * Used for adding new cohorts in long-term simulations
 */
export function getBirthRate(country: string): number {
  // Approximate birth rates per 1000 population
  const birthRates: Record<string, number> = {
    BD: 17.9,
    KE: 27.2,
    GE: 12.5,
    NG: 35.5,
    IN: 17.6,
    PK: 27.3,
    ET: 31.8,
    PH: 20.8,
    ID: 16.3,
    ZA: 19.8,
  };

  return birthRates[country.toUpperCase()] ?? 20; // default 20 per 1000
}
