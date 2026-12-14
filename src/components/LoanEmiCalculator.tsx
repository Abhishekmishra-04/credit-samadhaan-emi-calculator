import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AmortizationYearRow,
  EMI_LIMITS,
  EmiResult,
  TenureUnit,
  calculateEmi,
  calculateYearlyAmortization,
  convertTenureUnitValue,
  formatINR,
  validateAmount,
  validateInputs,
  validateRate,
  validateTenure,
} from '../utils/emi';
import styles from './LoanEmiCalculator.module.css';

export type ThemeMode = 'light' | 'dark';

export interface EmiCalculatorChange {
  amount: number | null;
  rate: number | null;
  tenure: number | null;
  tenureUnit: TenureUnit;
  isValid: boolean;
  result: EmiResult | null;
}

export interface LoanEmiCalculatorProps {
  defaultAmount?: number;
  defaultRate?: number;
  defaultTenure?: number;
  defaultTenureUnit?: TenureUnit;
  defaultTheme?: ThemeMode;
  onChange?: (state: EmiCalculatorChange) => void;
  onThemeChange?: (theme: ThemeMode) => void;
}

type FieldName = 'amount' | 'rate' | 'tenure';

const ALLOWED_CONTROL_KEYS = new Set([
  'Backspace',
  'Delete',
  'Tab',
  'Escape',
  'Enter',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
]);

function sanitizeNumericInput(value: string, allowDecimal: boolean): string {
  const withoutCommas = value.replace(/,/g, '');
  if (!allowDecimal) {
    return withoutCommas.replace(/[^0-9]/g, '');
  }
  const cleaned = withoutCommas.replace(/[^0-9.]/g, '');
  const firstDotIndex = cleaned.indexOf('.');
  if (firstDotIndex === -1) {
    return cleaned;
  }
  return (
    cleaned.slice(0, firstDotIndex + 1) +
    cleaned.slice(firstDotIndex + 1).replace(/\./g, '')
  );
}

function handleNumericKeyDown(
  event: React.KeyboardEvent<HTMLInputElement>,
  allowDecimal: boolean,
): void {
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return;
  }
  if (ALLOWED_CONTROL_KEYS.has(event.key)) {
    return;
  }
  if (/^\d$/.test(event.key)) {
    return;
  }
  if (
    allowDecimal &&
    event.key === '.' &&
    !event.currentTarget.value.includes('.')
  ) {
    return;
  }
  event.preventDefault();
}

function toInitialString(value: number | undefined, fallback: number): string {
  if (value === undefined) return String(fallback);
  return String(value);
}

export function LoanEmiCalculator({
  defaultAmount = 1_000_000,
  defaultRate = 8.5,
  defaultTenure = 20,
  defaultTenureUnit = 'years',
  defaultTheme = 'light',
  onChange,
  onThemeChange,
}: LoanEmiCalculatorProps) {
  const baseId = useId();
  const amountId = `${baseId}-amount`;
  const amountHintId = `${baseId}-amount-hint`;
  const amountErrorId = `${baseId}-amount-error`;
  const rateId = `${baseId}-rate`;
  const rateHintId = `${baseId}-rate-hint`;
  const rateErrorId = `${baseId}-rate-error`;
  const tenureId = `${baseId}-tenure`;
  const tenureHintId = `${baseId}-tenure-hint`;
  const tenureErrorId = `${baseId}-tenure-error`;

  const initialAmountStr = toInitialString(defaultAmount, 1_000_000);
  const initialRateStr = toInitialString(defaultRate, 8.5);
  const initialTenureStr = toInitialString(defaultTenure, 20);

  const [amountRaw, setAmountRaw] = useState<string>(initialAmountStr);
  const [rateRaw, setRateRaw] = useState<string>(initialRateStr);
  const [tenureRaw, setTenureRaw] = useState<string>(initialTenureStr);
  const [tenureUnit, setTenureUnit] = useState<TenureUnit>(defaultTenureUnit);
  const [theme, setTheme] = useState<ThemeMode>(defaultTheme);

  const getInitialTouched = (): Record<FieldName, boolean> => ({
    amount: Boolean(validateAmount(initialAmountStr)),
    rate: Boolean(validateRate(initialRateStr)),
    tenure: Boolean(validateTenure(initialTenureStr, defaultTenureUnit)),
  });

  const [touched, setTouched] =
    useState<Record<FieldName, boolean>>(getInitialTouched);

  const errors = useMemo(
    () => validateInputs(amountRaw, rateRaw, tenureRaw, tenureUnit),
    [amountRaw, rateRaw, tenureRaw, tenureUnit],
  );

  const isValid = !errors.amount && !errors.rate && !errors.tenure;

  const result = useMemo<EmiResult | null>(() => {
    if (!isValid) return null;
    return calculateEmi(
      Number(amountRaw),
      Number(rateRaw),
      Number(tenureRaw),
      tenureUnit,
    );
  }, [isValid, amountRaw, rateRaw, tenureRaw, tenureUnit]);

  const amortizationRows = useMemo<AmortizationYearRow[]>(() => {
    if (!isValid) return [];
    return calculateYearlyAmortization(
      Number(amountRaw),
      Number(rateRaw),
      Number(tenureRaw),
      tenureUnit,
    );
  }, [isValid, amountRaw, rateRaw, tenureRaw, tenureUnit]);

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!onChangeRef.current) return;
    const parsedAmount = Number(amountRaw);
    const parsedRate = Number(rateRaw);
    const parsedTenure = Number(tenureRaw);

    onChangeRef.current({
      amount:
        amountRaw.trim() !== '' && Number.isFinite(parsedAmount)
          ? parsedAmount
          : null,
      rate:
        rateRaw.trim() !== '' && Number.isFinite(parsedRate)
          ? parsedRate
          : null,
      tenure:
        tenureRaw.trim() !== '' && Number.isFinite(parsedTenure)
          ? parsedTenure
          : null,
      tenureUnit,
      isValid,
      result,
    });
  }, [amountRaw, rateRaw, tenureRaw, tenureUnit, isValid, result]);

  const handleAmountChange = (value: string) => {
    setAmountRaw(sanitizeNumericInput(value, true));
    setTouched((prev) => (prev.amount ? prev : { ...prev, amount: true }));
  };

  const handleRateChange = (value: string) => {
    setRateRaw(sanitizeNumericInput(value, true));
    setTouched((prev) => (prev.rate ? prev : { ...prev, rate: true }));
  };

  const handleTenureChange = (value: string) => {
    setTenureRaw(sanitizeNumericInput(value, false));
    setTouched((prev) => (prev.tenure ? prev : { ...prev, tenure: true }));
  };

  const handleBlur = (field: FieldName) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const handleUnitChange = (nextUnit: TenureUnit) => {
    if (nextUnit === tenureUnit) return;
    setTenureRaw((prev) => convertTenureUnitValue(prev, tenureUnit, nextUnit));
    setTenureUnit(nextUnit);
    setTouched((prev) => (prev.tenure ? prev : { ...prev, tenure: true }));
  };

  const handleReset = () => {
    setAmountRaw(initialAmountStr);
    setRateRaw(initialRateStr);
    setTenureRaw(initialTenureStr);
    setTenureUnit(defaultTenureUnit);
    setTouched(getInitialTouched());
  };

  const handleThemeChange = (nextTheme: ThemeMode) => {
    if (nextTheme === theme) return;
    setTheme(nextTheme);
    onThemeChange?.(nextTheme);
  };

  const isModified =
    amountRaw !== initialAmountStr ||
    rateRaw !== initialRateStr ||
    tenureRaw !== initialTenureStr ||
    tenureUnit !== defaultTenureUnit;

  const maxTenure =
    tenureUnit === 'years'
      ? EMI_LIMITS.MAX_TENURE_YEARS
      : EMI_LIMITS.MAX_TENURE_MONTHS;

  const sliderAmount = Number.isFinite(Number(amountRaw))
    ? Math.min(
        EMI_LIMITS.MAX_AMOUNT,
        Math.max(EMI_LIMITS.MIN_AMOUNT, Number(amountRaw) || EMI_LIMITS.MIN_AMOUNT),
      )
    : EMI_LIMITS.MIN_AMOUNT;

  const sliderRate = Number.isFinite(Number(rateRaw))
    ? Math.min(
        EMI_LIMITS.MAX_RATE,
        Math.max(EMI_LIMITS.MIN_RATE, Number(rateRaw) || EMI_LIMITS.MIN_RATE),
      )
    : EMI_LIMITS.MIN_RATE;

  const sliderTenure = Number.isFinite(Number(tenureRaw))
    ? Math.min(maxTenure, Math.max(1, Math.round(Number(tenureRaw)) || 1))
    : 1;

  const amountError = touched.amount ? errors.amount : undefined;
  const rateError = touched.rate ? errors.rate : undefined;
  const tenureError = touched.tenure ? errors.tenure : undefined;

  const principalShare =
    result && result.totalPayment > 0
      ? (result.principal / result.totalPayment) * 100
      : 100;
  const interestShare = Math.max(0, 100 - principalShare);

  return (
    <section
      className={styles.card}
      data-theme={theme}
      aria-labelledby={`${baseId}-heading`}
    >
      <header className={styles.header}>
        <div className={styles.headerTop}>
          <div>
            <h1 id={`${baseId}-heading`} className={styles.title}>
              Loan EMI Calculator
            </h1>
            <p className={styles.subtitle}>
              Estimate your monthly installment, total interest, and repayment
              schedule.
            </p>
          </div>

          <div
            className={styles.themeToggle}
            role="group"
            aria-label="Color theme"
          >
            <button
              type="button"
              className={`${styles.themeButton} ${
                theme === 'light' ? styles.themeButtonActive : ''
              }`}
              aria-pressed={theme === 'light'}
              onClick={() => handleThemeChange('light')}
            >
              Light
            </button>
            <button
              type="button"
              className={`${styles.themeButton} ${
                theme === 'dark' ? styles.themeButtonActive : ''
              }`}
              aria-pressed={theme === 'dark'}
              onClick={() => handleThemeChange('dark')}
            >
              Dark
            </button>
          </div>
        </div>
      </header>

      <div className={styles.grid}>
        <form
          className={styles.form}
          noValidate
          onSubmit={(event) => event.preventDefault()}
        >
          {/* Loan Amount */}
          <div className={styles.field}>
            <div className={styles.labelRow}>
              <label htmlFor={amountId} className={styles.label}>
                Loan Amount
              </label>
              <span id={amountHintId} className={styles.hint}>
                ₹10,000 – ₹10,00,00,000
              </span>
            </div>
            <div
              className={`${styles.inputWrapper} ${
                amountError ? styles.inputWrapperError : ''
              }`}
            >
              <span className={styles.affix} aria-hidden="true">
                ₹
              </span>
              <input
                id={amountId}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                className={styles.input}
                value={amountRaw}
                onChange={(e) => handleAmountChange(e.target.value)}
                onKeyDown={(e) => handleNumericKeyDown(e, true)}
                onBlur={() => handleBlur('amount')}
                aria-invalid={Boolean(amountError)}
                aria-describedby={amountError ? amountErrorId : amountHintId}
              />
            </div>
            <input
              type="range"
              className={styles.slider}
              min={EMI_LIMITS.MIN_AMOUNT}
              max={EMI_LIMITS.MAX_AMOUNT}
              step={10_000}
              value={sliderAmount}
              onChange={(e) => handleAmountChange(e.target.value)}
              aria-label="Loan amount slider"
            />
            {amountError && (
              <p id={amountErrorId} className={styles.error} role="alert">
                {amountError}
              </p>
            )}
          </div>

          {/* Annual Interest Rate */}
          <div className={styles.field}>
            <div className={styles.labelRow}>
              <label htmlFor={rateId} className={styles.label}>
                Annual Interest Rate
              </label>
              <span id={rateHintId} className={styles.hint}>
                0% – 40% (up to 2 decimals)
              </span>
            </div>
            <div
              className={`${styles.inputWrapper} ${
                rateError ? styles.inputWrapperError : ''
              }`}
            >
              <input
                id={rateId}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                className={styles.input}
                value={rateRaw}
                onChange={(e) => handleRateChange(e.target.value)}
                onKeyDown={(e) => handleNumericKeyDown(e, true)}
                onBlur={() => handleBlur('rate')}
                aria-invalid={Boolean(rateError)}
                aria-describedby={rateError ? rateErrorId : rateHintId}
              />
              <span className={styles.affix} aria-hidden="true">
                %
              </span>
            </div>
            <input
              type="range"
              className={styles.slider}
              min={EMI_LIMITS.MIN_RATE}
              max={EMI_LIMITS.MAX_RATE}
              step={0.1}
              value={sliderRate}
              onChange={(e) => handleRateChange(e.target.value)}
              aria-label="Annual interest rate slider"
            />
            {rateError && (
              <p id={rateErrorId} className={styles.error} role="alert">
                {rateError}
              </p>
            )}
          </div>

          {/* Loan Tenure */}
          <div className={styles.field}>
            <div className={styles.labelRow}>
              <label htmlFor={tenureId} className={styles.label}>
                Loan Tenure
              </label>
              <span id={tenureHintId} className={styles.hint}>
                1 – {maxTenure} {tenureUnit}
              </span>
            </div>
            <div className={styles.tenureRow}>
              <div
                className={`${styles.inputWrapper} ${styles.tenureInputWrapper} ${
                  tenureError ? styles.inputWrapperError : ''
                }`}
              >
                <input
                  id={tenureId}
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  className={styles.input}
                  value={tenureRaw}
                  onChange={(e) => handleTenureChange(e.target.value)}
                  onKeyDown={(e) => handleNumericKeyDown(e, false)}
                  onBlur={() => handleBlur('tenure')}
                  aria-invalid={Boolean(tenureError)}
                  aria-describedby={tenureError ? tenureErrorId : tenureHintId}
                />
              </div>
              <div
                className={styles.unitToggle}
                role="group"
                aria-label="Tenure unit"
              >
                <button
                  type="button"
                  className={`${styles.unitButton} ${
                    tenureUnit === 'years' ? styles.unitButtonActive : ''
                  }`}
                  aria-pressed={tenureUnit === 'years'}
                  onClick={() => handleUnitChange('years')}
                >
                  Years
                </button>
                <button
                  type="button"
                  className={`${styles.unitButton} ${
                    tenureUnit === 'months' ? styles.unitButtonActive : ''
                  }`}
                  aria-pressed={tenureUnit === 'months'}
                  onClick={() => handleUnitChange('months')}
                >
                  Months
                </button>
              </div>
            </div>
            <input
              type="range"
              className={styles.slider}
              min={1}
              max={maxTenure}
              step={1}
              value={sliderTenure}
              onChange={(e) => handleTenureChange(e.target.value)}
              aria-label="Loan tenure slider"
            />
            {tenureError && (
              <p id={tenureErrorId} className={styles.error} role="alert">
                {tenureError}
              </p>
            )}
          </div>

          <div className={styles.formActions}>
            <button
              type="button"
              className={styles.resetButton}
              onClick={handleReset}
              disabled={!isModified}
            >
              Reset
            </button>
          </div>
        </form>

        {/* Results Panel */}
        <div
          className={styles.resultsPanel}
          aria-live="polite"
          aria-atomic="true"
        >
          {result ? (
            <>
              <div className={styles.primaryResult}>
                <span className={styles.resultLabel}>Monthly EMI</span>
                <strong className={styles.emiValue}>
                  {formatINR(result.monthlyEmi)}
                </strong>
                <span className={styles.resultSubnote}>
                  for {result.tenureMonths}{' '}
                  {result.tenureMonths === 1 ? 'month' : 'months'}
                </span>
              </div>

              <dl className={styles.breakdownList}>
                <div className={styles.breakdownItem}>
                  <dt className={styles.breakdownTerm}>
                    <span
                      className={`${styles.dot} ${styles.dotPrincipal}`}
                      aria-hidden="true"
                    />
                    Principal Amount
                  </dt>
                  <dd className={styles.breakdownValue}>
                    {formatINR(result.principal)}
                  </dd>
                </div>

                <div className={styles.breakdownItem}>
                  <dt className={styles.breakdownTerm}>
                    <span
                      className={`${styles.dot} ${styles.dotInterest}`}
                      aria-hidden="true"
                    />
                    Total Interest Payable
                  </dt>
                  <dd className={styles.breakdownValue}>
                    {formatINR(result.totalInterest)}
                  </dd>
                </div>

                <div className={`${styles.breakdownItem} ${styles.totalRow}`}>
                  <dt className={styles.breakdownTerm}>Total Payment</dt>
                  <dd className={styles.breakdownValue}>
                    {formatINR(result.totalPayment)}
                  </dd>
                </div>
              </dl>

              <div className={styles.visualSection}>
                <div
                  className={styles.barTrack}
                  role="img"
                  aria-label={`Principal ${principalShare.toFixed(1)}% and Interest ${interestShare.toFixed(1)}% of total payment`}
                >
                  <div
                    className={styles.barPrincipal}
                    style={{ width: `${principalShare}%` }}
                  />
                  <div
                    className={styles.barInterest}
                    style={{ width: `${interestShare}%` }}
                  />
                </div>
                <div className={styles.barLegend}>
                  <span>Principal ({principalShare.toFixed(1)}%)</span>
                  <span>Interest ({interestShare.toFixed(1)}%)</span>
                </div>
              </div>

              <p className={styles.disclaimer}>
                Estimate only, actual EMI may vary by lender.
              </p>
            </>
          ) : (
            <div className={styles.invalidState}>
              <p className={styles.invalidTitle}>Results unavailable</p>
              <p className={styles.invalidText}>
                Fix the highlighted input fields to calculate your monthly EMI
                and repayment breakdown.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Year-wise Amortization Table */}
      {result && amortizationRows.length > 0 && (
        <section
          className={styles.amortizationSection}
          aria-labelledby={`${baseId}-amortization-heading`}
        >
          <h2
            id={`${baseId}-amortization-heading`}
            className={styles.amortizationTitle}
          >
            Year-wise Amortization Schedule
          </h2>
          <div
            className={styles.tableScroll}
            tabIndex={0}
            role="region"
            aria-label="Year-wise amortization schedule"
          >
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Year</th>
                  <th scope="col" className={styles.numericCol}>
                    Principal Paid
                  </th>
                  <th scope="col" className={styles.numericCol}>
                    Interest Paid
                  </th>
                  <th scope="col" className={styles.numericCol}>
                    Total Payment
                  </th>
                  <th scope="col" className={styles.numericCol}>
                    Closing Balance
                  </th>
                </tr>
              </thead>
              <tbody>
                {amortizationRows.map((row) => (
                  <tr key={row.year}>
                    <th scope="row">Year {row.year}</th>
                    <td className={styles.numericCol}>
                      {formatINR(row.principalPaid)}
                    </td>
                    <td className={styles.numericCol}>
                      {formatINR(row.interestPaid)}
                    </td>
                    <td className={styles.numericCol}>
                      {formatINR(row.totalPayment)}
                    </td>
                    <td className={styles.numericCol}>
                      {formatINR(row.closingBalance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </section>
  );
}
