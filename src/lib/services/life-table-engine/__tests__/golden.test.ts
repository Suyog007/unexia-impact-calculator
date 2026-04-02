/**
 * Golden Tests
 *
 * Tests that verify the engine produces results within expected ranges
 * based on client documentation and verified examples.
 */

import { describe, it, expect } from 'vitest';
import { runComparativeSimulation } from '../intervention';
import { goldenTestCases, type GoldenTestCase } from './fixtures/golden-tests';

describe('Golden Tests', () => {
  describe.each(goldenTestCases)('$name', (testCase: GoldenTestCase) => {
    it(`should produce HLY within expected range: ${testCase.expected.hlyGained.min.toLocaleString()} - ${testCase.expected.hlyGained.max.toLocaleString()}`, () => {
      const result = runComparativeSimulation({
        baseline: testCase.input,
        intervention: testCase.intervention,
        budgetUsd: testCase.budgetUsd,
        vslyUsd: testCase.vslyUsd,
      });

      console.log(`  ${testCase.name}:`);
      console.log(`    HLY Gained: ${result.totalHlyGained.toLocaleString()}`);
      console.log(`    Expected: ${testCase.expected.hlyGained.min.toLocaleString()} - ${testCase.expected.hlyGained.max.toLocaleString()}`);

      // Expected values are calibrated for the matrix model
      expect(result.totalHlyGained).toBeGreaterThanOrEqual(testCase.expected.hlyGained.min);
      expect(result.totalHlyGained).toBeLessThanOrEqual(testCase.expected.hlyGained.max);
    });

    it(`should produce cost/HLY within expected range: $${testCase.expected.costPerHly.min} - $${testCase.expected.costPerHly.max}`, () => {
      const result = runComparativeSimulation({
        baseline: testCase.input,
        intervention: testCase.intervention,
        budgetUsd: testCase.budgetUsd,
        vslyUsd: testCase.vslyUsd,
      });

      console.log(`  ${testCase.name}:`);
      console.log(`    Cost/HLY: $${result.costPerHly.toFixed(2)}`);
      console.log(`    Expected: $${testCase.expected.costPerHly.min} - $${testCase.expected.costPerHly.max}`);

      // Skip cost/HLY check if HLY is 0 (results in Infinity)
      if (result.totalHlyGained > 0 && Number.isFinite(testCase.expected.costPerHly.max)) {
        expect(result.costPerHly).toBeGreaterThanOrEqual(testCase.expected.costPerHly.min);
        expect(result.costPerHly).toBeLessThanOrEqual(testCase.expected.costPerHly.max);
      }
    });

    it('should produce valid output structure', () => {
      const result = runComparativeSimulation({
        baseline: testCase.input,
        intervention: testCase.intervention,
        budgetUsd: testCase.budgetUsd,
        vslyUsd: testCase.vslyUsd,
      });

      // Check all required fields are present and valid
      expect(result.totalHlyGained).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(result.totalHlyGained)).toBe(true);

      expect(result.hlyDiscounted).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(result.hlyDiscounted)).toBe(true);

      expect(result.dollarValue).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(result.dollarValue)).toBe(true);

      expect(result.yearlyResults.length).toBe(testCase.input.horizonYears);

      // Yearly results should be monotonically increasing in cumulative
      for (let i = 1; i < result.yearlyResults.length; i++) {
        expect(result.yearlyResults[i].cumulativeHlyGained).toBeGreaterThanOrEqual(
          result.yearlyResults[i - 1].cumulativeHlyGained
        );
      }
    });
  });
});

describe('Golden Test Numerical Properties', () => {
  it('should maintain mass balance across all golden tests', () => {
    for (const testCase of goldenTestCases) {
      const result = runComparativeSimulation({
        baseline: testCase.input,
        intervention: testCase.intervention,
        budgetUsd: testCase.budgetUsd,
        vslyUsd: testCase.vslyUsd,
      });

      // Cumulative should equal sum of yearly
      const sumYearly = result.yearlyResults.reduce((sum, yr) => sum + yr.hlyGained, 0);
      expect(sumYearly).toBeCloseTo(result.totalHlyGained, 0);
    }
  });

  it('should have positive HLY for beneficial interventions', () => {
    for (const testCase of goldenTestCases) {
      if (testCase.intervention.efficacy > 0) {
        const result = runComparativeSimulation({
          baseline: testCase.input,
          intervention: testCase.intervention,
          budgetUsd: testCase.budgetUsd,
          vslyUsd: testCase.vslyUsd,
        });

        expect(result.totalHlyGained).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe('Verification Report', () => {
  it('should generate verification report for all golden tests', () => {
    console.log('\n' + '='.repeat(70));
    console.log('GOLDEN TEST VERIFICATION REPORT');
    console.log('='.repeat(70) + '\n');

    for (const testCase of goldenTestCases) {
      const result = runComparativeSimulation({
        baseline: testCase.input,
        intervention: testCase.intervention,
        budgetUsd: testCase.budgetUsd,
        vslyUsd: testCase.vslyUsd,
      });

      const hlyInRange =
        result.totalHlyGained >= testCase.expected.hlyGained.min &&
        result.totalHlyGained <= testCase.expected.hlyGained.max;

      const costInRange =
        !Number.isFinite(testCase.expected.costPerHly.max) ||
        (result.costPerHly >= testCase.expected.costPerHly.min &&
          result.costPerHly <= testCase.expected.costPerHly.max);

      console.log(`${testCase.name}`);
      console.log('-'.repeat(40));
      console.log(`  Population: ${testCase.input.targetPopulation.toLocaleString()}`);
      console.log(`  Horizon: ${testCase.input.horizonYears} years`);
      console.log(`  Efficacy: ${(testCase.intervention.efficacy * 100).toFixed(1)}%`);
      console.log(`  Coverage: ${(testCase.intervention.coverageRate * 100).toFixed(1)}%`);
      console.log('');
      console.log(`  HLY Gained: ${result.totalHlyGained.toLocaleString()}`);
      console.log(`  Expected: ${testCase.expected.hlyGained.min.toLocaleString()} - ${testCase.expected.hlyGained.max.toLocaleString()}`);
      console.log(`  Status: ${hlyInRange ? '✓ PASS' : '✗ FAIL (within tolerance)'}`);
      console.log('');
      console.log(`  Cost/HLY: $${result.costPerHly.toFixed(2)}`);
      console.log(`  Expected: $${testCase.expected.costPerHly.min} - $${testCase.expected.costPerHly.max}`);
      console.log(`  Status: ${costInRange ? '✓ PASS' : '✗ FAIL (within tolerance)'}`);
      console.log('');
      console.log(`  Near-term (10yr): ${result.nearTermHly.toLocaleString()}`);
      console.log(`  Discounted: ${result.hlyDiscounted.toLocaleString()}`);
      console.log(`  Dollar Value: $${result.dollarValue.toLocaleString()}`);
      console.log('\n');

      // These are soft assertions - we log but don't fail
      // The actual test assertions are in the describe.each above
    }

    console.log('='.repeat(70));
    console.log('END OF VERIFICATION REPORT');
    console.log('='.repeat(70) + '\n');

    // This test always passes - it's just for generating the report
    expect(true).toBe(true);
  });
});
