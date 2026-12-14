import { describe, expect, it } from 'vitest';
import {
  EMI_LIMITS,
  calculateEmi,
  calculateYearlyAmortization,
  convertTenureUnitValue,
  formatINR,
  validateAmount,
  validateRate,
  validateTenure,
} from './emi';

describe('calculateEmi', () => {
  it('calculates normal loan case accurately (years and months parity)', () => {
    // P = 10,00,000, rate = 8.5%, n = 20 years (240 months)
    // r = 8.5 / 12 / 100 = 0.0070833333...
    // Exact EMI = 8678.2323..., Total Payment = 2082775.76..., Total Interest = 1082775.76...
    const yearlyResult = calculateEmi(1_000_000, 8.5, 20, 'years');
    const monthlyResult = calculateEmi(1_000_000, 8.5, 240, 'months');

    expect(yearlyResult).toEqual({
      monthlyEmi: 8678,
      totalInterest: 1_082_776,
      totalPayment: 2_082_776,
      principal: 1_000_000,
      tenureMonths: 240,
    });
    expect(monthlyResult).toEqual(yearlyResult);
  });

  it('handles 0% interest rate using EMI = P / n', () => {
    const result = calculateEmi(120_000, 0, 12, 'months');

    expect(result).toEqual({
      monthlyEmi: 10_000,
      totalInterest: 0,
      totalPayment: 120_000,
      principal: 120_000,
      tenureMonths: 12,
    });

    // Non-divisible principal keeps totalPayment exact and totalInterest = 0
    const fractionalZeroRate = calculateEmi(10_000, 0, 12, 'months');
    expect(fractionalZeroRate.monthlyEmi).toBe(833);
    expect(fractionalZeroRate.totalInterest).toBe(0);
    expect(fractionalZeroRate.totalPayment).toBe(10_000);
  });

  it('calculates minimum boundary values correctly', () => {
    const minMonthly = calculateEmi(
      EMI_LIMITS.MIN_AMOUNT,
      EMI_LIMITS.MIN_RATE,
      EMI_LIMITS.MIN_TENURE_MONTHS,
      'months',
    );
    expect(minMonthly).toEqual({
      monthlyEmi: 10_000,
      totalInterest: 0,
      totalPayment: 10_000,
      principal: 10_000,
      tenureMonths: 1,
    });

    const minYearlyWithInterest = calculateEmi(
      EMI_LIMITS.MIN_AMOUNT,
      12,
      EMI_LIMITS.MIN_TENURE_YEARS,
      'years',
    );
    expect(minYearlyWithInterest.monthlyEmi).toBe(888);
    expect(minYearlyWithInterest.totalPayment).toBe(10_662);
    expect(minYearlyWithInterest.totalInterest).toBe(662);
    expect(minYearlyWithInterest.tenureMonths).toBe(12);
  });

  it('calculates maximum boundary values safely without overflow', () => {
    const maxResult = calculateEmi(
      EMI_LIMITS.MAX_AMOUNT,
      EMI_LIMITS.MAX_RATE,
      EMI_LIMITS.MAX_TENURE_YEARS,
      'years',
    );

    expect(maxResult.tenureMonths).toBe(360);
    expect(maxResult.principal).toBe(100_000_000);
    expect(maxResult.monthlyEmi).toBe(3_333_358);
    expect(maxResult.totalPayment).toBe(1_200_008_967);
    expect(maxResult.totalInterest).toBe(1_100_008_967);
  });

  it('throws RangeError for out-of-bounds or negative inputs', () => {
    expect(() => calculateEmi(-10_000, 8.5, 10, 'years')).toThrow(RangeError);
    expect(() => calculateEmi(10_000, -1, 10, 'years')).toThrow(RangeError);
    expect(() => calculateEmi(10_000, 8.5, 0, 'months')).toThrow(RangeError);
    expect(() => calculateEmi(Number.POSITIVE_INFINITY, 8.5, 10, 'years')).toThrow(
      RangeError,
    );
  });
});

describe('formatINR', () => {
  it('formats numbers using Indian numbering system', () => {
    expect(formatINR(1234567)).toBe('₹12,34,567');
    expect(formatINR(10000)).toBe('₹10,000');
    expect(formatINR(100000000)).toBe('₹10,00,00,000');
    expect(formatINR(0)).toBe('₹0');
  });

  it('handles non-finite values safely', () => {
    expect(formatINR(Number.NaN)).toBe('₹0');
    expect(formatINR(Number.POSITIVE_INFINITY)).toBe('₹0');
  });
});

describe('validation helpers', () => {
  it('validates loan amount rules', () => {
    expect(validateAmount('')).toBe('Loan amount is required.');
    expect(validateAmount('abc')).toBe('Enter a valid numeric loan amount.');
    expect(validateAmount('-50000')).toBe('Loan amount cannot be negative.');
    expect(validateAmount('9999')).toBe(
      'Loan amount must be between ₹10,000 and ₹10,00,00,000.',
    );
    expect(validateAmount('100000001')).toBe(
      'Loan amount must be between ₹10,000 and ₹10,00,00,000.',
    );
    expect(validateAmount('9'.repeat(400))).toBe(
      'Loan amount must be between ₹10,000 and ₹10,00,00,000.',
    );
    expect(validateAmount('10000')).toBeUndefined();
    expect(validateAmount('100000000')).toBeUndefined();
  });

  it('validates interest rate rules', () => {
    expect(validateRate('')).toBe('Interest rate is required.');
    expect(validateRate('8.5.1')).toBe('Enter a valid numeric interest rate.');
    expect(validateRate('-0.5')).toBe('Interest rate cannot be negative.');
    expect(validateRate('40.01')).toBe('Interest rate must be between 0% and 40%.');
    expect(validateRate('8.125')).toBe(
      'Interest rate can have at most 2 decimal places.',
    );
    expect(validateRate('0')).toBeUndefined();
    expect(validateRate('8.75')).toBeUndefined();
    expect(validateRate('40')).toBeUndefined();
  });

  it('validates tenure rules for years and months', () => {
    expect(validateTenure('', 'years')).toBe('Loan tenure is required.');
    expect(validateTenure('-5', 'years')).toBe('Loan tenure cannot be negative.');
    expect(validateTenure('1.5', 'years')).toBe('Loan tenure must be a whole number.');
    expect(validateTenure('0', 'years')).toBe(
      'Loan tenure must be between 1 and 30 years.',
    );
    expect(validateTenure('31', 'years')).toBe(
      'Loan tenure must be between 1 and 30 years.',
    );
    expect(validateTenure('361', 'months')).toBe(
      'Loan tenure must be between 1 and 360 months.',
    );
    expect(validateTenure('30', 'years')).toBeUndefined();
    expect(validateTenure('360', 'months')).toBeUndefined();
  });

  it('converts tenure values cleanly when toggling units', () => {
    expect(convertTenureUnitValue('20', 'years', 'months')).toBe('240');
    expect(convertTenureUnitValue('240', 'months', 'years')).toBe('20');
    expect(convertTenureUnitValue('1', 'months', 'years')).toBe('1');
    expect(convertTenureUnitValue('', 'years', 'months')).toBe('');
  });
});

describe('calculateYearlyAmortization', () => {
  it('generates full year-wise schedule ending with zero closing balance', () => {
    const schedule = calculateYearlyAmortization(1_000_000, 8.5, 20, 'years');

    expect(schedule).toHaveLength(20);
    expect(schedule[0].year).toBe(1);
    expect(schedule[0].closingBalance).toBeGreaterThan(0);
    expect(schedule[19].year).toBe(20);
    expect(schedule[19].closingBalance).toBe(0);

    const totalPrincipalPaid = schedule.reduce(
      (sum, row) => sum + row.principalPaid,
      0,
    );
    expect(Math.abs(totalPrincipalPaid - 1_000_000)).toBeLessThanOrEqual(20);
  });

  it('handles 0% interest rate and partial final year in months mode', () => {
    const schedule = calculateYearlyAmortization(180_000, 0, 18, 'months');

    expect(schedule).toEqual([
      {
        year: 1,
        principalPaid: 120_000,
        interestPaid: 0,
        totalPayment: 120_000,
        closingBalance: 60_000,
      },
      {
        year: 2,
        principalPaid: 60_000,
        interestPaid: 0,
        totalPayment: 60_000,
        closingBalance: 0,
      },
    ]);
  });
});

