/**
 * Life Table Types and Exports
 *
 * Data structures for UN World Population Prospects mortality data
 * used in the multi-state life table simulation engine.
 */

export interface LifeTableEntry {
  age: number;
  mortality_rate: number; // μH - probability of death (qx)
  survival_rate: number; // 1 - mortality_rate (px)
  life_expectancy?: number; // remaining life expectancy at this age (ex)
}

export interface CountryLifeTable {
  country: string; // ISO 3166-1 alpha-2 code
  country_name: string;
  year: number; // reference year for the data
  source: string; // e.g., "UN WPP 2024"
  male: LifeTableEntry[];
  female: LifeTableEntry[];
  combined: LifeTableEntry[];
}

export interface AgeDistribution {
  country: string;
  year: number;
  distribution: number[]; // proportion of population at each age (0-99)
  total_population: number;
}

// Supported countries with life table data
export const SUPPORTED_COUNTRIES = [
  'BD', // Bangladesh
  'KE', // Kenya
  'GE', // Georgia
  'NG', // Nigeria
  'IN', // India
  'PK', // Pakistan
  'ET', // Ethiopia
  'PH', // Philippines
  'ID', // Indonesia
  'ZA', // South Africa
] as const;

export type SupportedCountry = (typeof SUPPORTED_COUNTRIES)[number];

// Country name mapping
export const COUNTRY_NAMES: Record<SupportedCountry, string> = {
  BD: 'Bangladesh',
  KE: 'Kenya',
  GE: 'Georgia',
  NG: 'Nigeria',
  IN: 'India',
  PK: 'Pakistan',
  ET: 'Ethiopia',
  PH: 'Philippines',
  ID: 'Indonesia',
  ZA: 'South Africa',
};

// Re-export data
export { UN_WPP_DATA } from './un-wpp-2024';
