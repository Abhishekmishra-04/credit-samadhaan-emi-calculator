export type TenureUnit = 'years' | 'months';

export interface EmiResult {
  /** Monthly EMI rounded to the nearest rupee */
  monthlyEmi: number;
  /** Total interest payable rounded to the nearest rupee */
  totalInterest: number;
  /** Total payment (principal + interest) rounded to the nearest rupee */
  totalPayment: number;
  /** Principal loan amount rounded to the nearest rupee */
  principal: number;
  /** Loan tenure expressed in months */
  tenureMonths: number;
}

export interface AmortizationYearRow {
  /** 1-based loan year */
  year: number;
  /** Total principal repaid during this year (rounded to nearest rupee) */
  principalPaid: number;
  /** Total interest paid during this year (rounded to nearest rupee) */
  interestPaid: number;
  /** Total payment made during this year (rounded to nearest rupee) */
  totalPayment: number;
  /** Remaining principal balance at the end of this year (rounded to nearest rupee) */
  closingBalance: number;
}

export interface ValidationErrors {
  amount?: string;
  rate?: string;
  tenure?: string;
}

export const EMI_LIMITS = {
  MIN_AMOUNT: 10_000,
  MAX_AMOUNT: 100_000_000, // ₹10,00,00,000
  MIN_RATE: 0,
  MAX_RATE: 40,
  MAX_RATE_DECIMALS: 2,
  MIN_TENURE_YEARS: 1,
  MAX_TENURE_YEARS: 30,
  MIN_TENURE_MONTHS: 1,
  MAX_TENURE_MONTHS: 360,
} as const;

const indianNumberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

/**
 * Formats a numeric rupee amount using the Indian numbering system (e.g., ₹12,34,567).
 */
export function formatINR(value: number): string {
  if (!Number.isFinite(value)) {
    return '₹0';
  }
  const rounded = Math.round(value);
  const absFormatted = indianNumberFormatter.format(Math.abs(rounded));
  return rounded < 0 ? `-₹${absFormatted}` : `₹${absFormatted}`;
}

/**
 * Validates the loan amount input string.
 * Required, numeric, within ₹10,000 to ₹10,00,00,000.
 */
export function validateAmount(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) {
    return 'Loan amount is required.';
  }
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
    return 'Enter a valid numeric loan amount.';
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value)) {
    return 'Loan amount must be between ₹10,000 and ₹10,00,00,000.';
  }
  if (value < 0) {
    return 'Loan amount cannot be negative.';
  }
  if (value < EMI_LIMITS.MIN_AMOUNT || value > EMI_LIMITS.MAX_AMOUNT) {
    return 'Loan amount must be between ₹10,000 and ₹10,00,00,000.';
  }
  return undefined;
}

/**
 * Validates the annual interest rate input string.
 * Required, numeric, within 0 to 40, up to 2 decimal places.
 */
export function validateRate(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) {
    return 'Interest rate is required.';
  }
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
    return 'Enter a valid numeric interest rate.';
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value)) {
    return 'Interest rate must be between 0% and 40%.';
  }
  if (value < 0) {
    return 'Interest rate cannot be negative.';
  }
  if (value < EMI_LIMITS.MIN_RATE || value > EMI_LIMITS.MAX_RATE) {
    return 'Interest rate must be between 0% and 40%.';
  }
  const [, decimals] = trimmed.split('.');
  if (decimals && decimals.length > EMI_LIMITS.MAX_RATE_DECIMALS) {
    return 'Interest rate can have at most 2 decimal places.';
  }
  return undefined;
}

/**
 * Validates the loan tenure input string for the selected unit.
 * Required, whole number, 1 to 30 years or 1 to 360 months.
 */
export function validateTenure(raw: string, unit: TenureUnit): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) {
    return 'Loan tenure is required.';
  }
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
    return 'Enter a valid loan tenure.';
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value)) {
    return unit === 'years'
      ? 'Loan tenure must be between 1 and 30 years.'
      : 'Loan tenure must be between 1 and 360 months.';
  }
  if (value < 0) {
    return 'Loan tenure cannot be negative.';
  }
  if (!/^-?\d+$/.test(trimmed) || !Number.isInteger(value)) {
    return 'Loan tenure must be a whole number.';
  }
  if (unit === 'years') {
    if (value < EMI_LIMITS.MIN_TENURE_YEARS || value > EMI_LIMITS.MAX_TENURE_YEARS) {
      return 'Loan tenure must be between 1 and 30 years.';
    }
  } else if (
    value < EMI_LIMITS.MIN_TENURE_MONTHS ||
    value > EMI_LIMITS.MAX_TENURE_MONTHS
  ) {
    return 'Loan tenure must be between 1 and 360 months.';
  }
  return undefined;
}

/**
 * Validates all calculator fields together.
 */
export function validateInputs(
  amountRaw: string,
  rateRaw: string,
  tenureRaw: string,
  tenureUnit: TenureUnit,
): ValidationErrors {
  const errors: ValidationErrors = {};
  const amountError = validateAmount(amountRaw);
  const rateError = validateRate(rateRaw);
  const tenureError = validateTenure(tenureRaw, tenureUnit);

  if (amountError) errors.amount = amountError;
  if (rateError) errors.rate = rateError;
  if (tenureError) errors.tenure = tenureError;

  return errors;
}

/**
 * Converts tenure between years and months when switching units.
 * Returns a whole-number string clamped to the target unit's valid range,
 * or returns the original string if it is empty/non-numeric.
 */
export function convertTenureUnitValue(
  rawTenure: string,
  fromUnit: TenureUnit,
  toUnit: TenureUnit,
): string {
  if (fromUnit === toUnit) {
    return rawTenure;
  }
  const trimmed = rawTenure.trim();
  if (!/^\d+$/.test(trimmed)) {
    return rawTenure;
  }
  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return rawTenure;
  }

  if (fromUnit === 'years' && toUnit === 'months') {
    if (numeric > EMI_LIMITS.MAX_TENURE_YEARS) {
      return rawTenure;
    }
    return String(numeric * 12);
  }

  if (numeric > EMI_LIMITS.MAX_TENURE_MONTHS) {
    return rawTenure;
  }
  const years = Math.max(
    EMI_LIMITS.MIN_TENURE_YEARS,
    Math.round(numeric / 12),
  );
  return String(years);
}

function assertCalculationInputs(
  principal: number,
  annualRate: number,
  tenure: number,
  tenureUnit: TenureUnit,
): number {
  if (!Number.isFinite(principal) || principal < EMI_LIMITS.MIN_AMOUNT || principal > EMI_LIMITS.MAX_AMOUNT) {
    throw new RangeError('Principal is out of the supported range.');
  }
  if (!Number.isFinite(annualRate) || annualRate < EMI_LIMITS.MIN_RATE || annualRate > EMI_LIMITS.MAX_RATE) {
    throw new RangeError('Annual interest rate is out of the supported range.');
  }
  const maxTenure =
    tenureUnit === 'years' ? EMI_LIMITS.MAX_TENURE_YEARS : EMI_LIMITS.MAX_TENURE_MONTHS;
  if (!Number.isFinite(tenure) || !Number.isInteger(tenure) || tenure < 1 || tenure > maxTenure) {
    throw new RangeError('Tenure is out of the supported range.');
  }
  return tenureUnit === 'years' ? tenure * 12 : tenure;
}

function computeExactMonthlyEmi(
  principal: number,
  annualRate: number,
  tenureMonths: number,
): number {
  if (annualRate === 0) {
    return principal / tenureMonths;
  }
  const monthlyRate = annualRate / 12 / 100;
  const growthFactor = Math.pow(1 + monthlyRate, tenureMonths);
  return (principal * monthlyRate * growthFactor) / (growthFactor - 1);
}

/**
 * Calculates Monthly EMI, Total Interest Payable, and Total Payment.
 *
 * Formula:
 *   EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
 *   where r = annualRate / 12 / 100 and n = tenure in months.
 *   When annualRate === 0: EMI = P / n.
 */
export function calculateEmi(
  principal: number,
  annualRate: number,
  tenure: number,
  tenureUnit: TenureUnit = 'months',
): EmiResult {
  const tenureMonths = assertCalculationInputs(
    principal,
    annualRate,
    tenure,
    tenureUnit,
  );
  const exactEmi = computeExactMonthlyEmi(principal, annualRate, tenureMonths);
  const exactTotalPayment = exactEmi * tenureMonths;
  const exactTotalInterest = Math.max(0, exactTotalPayment - principal);

  return {
    monthlyEmi: Math.round(exactEmi),
    totalInterest: Math.round(exactTotalInterest),
    totalPayment: Math.round(exactTotalPayment),
    principal: Math.round(principal),
    tenureMonths,
  };
}

/**
 * Generates a year-wise amortization schedule aggregated over every 12 months
 * (plus any partial final year when tenure is given in months).
 */
export function calculateYearlyAmortization(
  principal: number,
  annualRate: number,
  tenure: number,
  tenureUnit: TenureUnit = 'months',
): AmortizationYearRow[] {
  const tenureMonths = assertCalculationInputs(
    principal,
    annualRate,
    tenure,
    tenureUnit,
  );
  const exactEmi = computeExactMonthlyEmi(principal, annualRate, tenureMonths);
  const monthlyRate = annualRate === 0 ? 0 : annualRate / 12 / 100;

  const schedule: AmortizationYearRow[] = [];
  let balance = principal;
  let yearPrincipal = 0;
  let yearInterest = 0;

  for (let month = 1; month <= tenureMonths; month++) {
    const interestForMonth = monthlyRate === 0 ? 0 : balance * monthlyRate;
    const principalForMonth =
      month === tenureMonths
        ? balance
        : Math.min(balance, exactEmi - interestForMonth);

    balance = Math.max(0, balance - principalForMonth);
    yearPrincipal += principalForMonth;
    yearInterest += interestForMonth;

    if (month % 12 === 0 || month === tenureMonths) {
      schedule.push({
        year: Math.ceil(month / 12),
        principalPaid: Math.round(yearPrincipal),
        interestPaid: Math.round(yearInterest),
        totalPayment: Math.round(yearPrincipal + yearInterest),
        closingBalance: Math.round(balance),
      });
      yearPrincipal = 0;
      yearInterest = 0;
    }
  }

  return schedule;
}
