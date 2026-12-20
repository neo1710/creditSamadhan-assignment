import { type CSSProperties, useEffect, useId, useMemo, useState } from 'react';
import {
  calculateEmi,
  type EmiResult,
  formatCurrency,
  LOAN_LIMITS,
  type LoanInputRaw,
  type TenureUnit,
  validateLoanInputs,
} from '../utils/emi';
import './EmiCalculator.css';

export interface EmiCalculatorProps {
  title?: string;
  initialAmount?: number | string;
  initialRate?: number | string;
  initialTenure?: number | string;
  initialTenureUnit?: TenureUnit;
  onEmiChange?: (result: EmiResult | null) => void;
}

function sliderPercent(value: number, min: number, max: number): string {
  if (!Number.isFinite(value)) return '0%';
  const clamped = Math.min(max, Math.max(min, value));
  return `${((clamped - min) / (max - min)) * 100}%`;
}

function clampNumericValue(raw: string, min: number, max: number, fallback: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function EmiCalculator({
  title = 'Loan EMI Calculator',
  initialAmount = LOAN_LIMITS.amount.default,
  initialRate = LOAN_LIMITS.annualRate.default,
  initialTenure = LOAN_LIMITS.tenureYears.default,
  initialTenureUnit = 'years',
  onEmiChange,
}: EmiCalculatorProps) {
  const uid = useId();
  const amountId = `${uid}-amount`;
  const amountErrId = `${uid}-amount-error`;
  const rateId = `${uid}-rate`;
  const rateErrId = `${uid}-rate-error`;
  const tenureId = `${uid}-tenure`;
  const tenureErrId = `${uid}-tenure-error`;

  const initialRawInput = useMemo<LoanInputRaw>(
    () => ({
      amount: String(initialAmount),
      annualRate: String(initialRate),
      tenure: String(initialTenure),
      tenureUnit: initialTenureUnit,
    }),
    [initialAmount, initialRate, initialTenure, initialTenureUnit],
  );

  const [inputs, setInputs] = useState<LoanInputRaw>(initialRawInput);

  const [showSchedule, setShowSchedule] = useState(false);

  // Sync external initial prop/attribute updates (useful for <loan-emi-calculator> attributes)
  useEffect(() => {
    setInputs(initialRawInput);
  }, [initialRawInput]);

  const { errors, parsed } = useMemo(() => validateLoanInputs(inputs), [inputs]);
  const result = useMemo(() => (parsed ? calculateEmi(parsed) : null), [parsed]);

  useEffect(() => {
    onEmiChange?.(result);
  }, [result, onEmiChange]);

  const handleFieldChange = (field: 'amount' | 'annualRate' | 'tenure', value: string) => {
    setInputs((prev) => ({ ...prev, [field]: value }));
  };

  const handleUnitChange = (nextUnit: TenureUnit) => {
    setInputs((prev) => {
      if (prev.tenureUnit === nextUnit) return prev;
      const currentLimits =
        prev.tenureUnit === 'years' ? LOAN_LIMITS.tenureYears : LOAN_LIMITS.tenureMonths;
      const trimmed = prev.tenure.trim();
      const current = /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(trimmed) ? Number(trimmed) : Number.NaN;

      // Only convert when the current tenure is in-range; preserve invalid/out-of-range inputs
      // so validation messages stay visible instead of silently masking errors.
      if (!Number.isFinite(current) || current < currentLimits.min || current > currentLimits.max) {
        return { ...prev, tenureUnit: nextUnit };
      }

      const converted =
        nextUnit === 'months'
          ? Math.min(LOAN_LIMITS.tenureMonths.max, Math.round(current * 12))
          : Math.max(LOAN_LIMITS.tenureYears.min, Math.round(current / 12));

      return {
        ...prev,
        tenureUnit: nextUnit,
        tenure: String(converted),
      };
    });
  };

  const handleReset = () => {
    setInputs(initialRawInput);
    setShowSchedule(false);
  };

  const tenureLimits =
    inputs.tenureUnit === 'years' ? LOAN_LIMITS.tenureYears : LOAN_LIMITS.tenureMonths;

  const amountSliderVal = clampNumericValue(
    inputs.amount,
    LOAN_LIMITS.amount.min,
    LOAN_LIMITS.amount.sliderMax,
    LOAN_LIMITS.amount.default,
  );
  const rateSliderVal = clampNumericValue(
    inputs.annualRate,
    LOAN_LIMITS.annualRate.min,
    LOAN_LIMITS.annualRate.sliderMax,
    LOAN_LIMITS.annualRate.default,
  );
  const tenureSliderVal = clampNumericValue(
    inputs.tenure,
    tenureLimits.min,
    tenureLimits.max,
    tenureLimits.default,
  );

  const isDirty =
    inputs.amount !== initialRawInput.amount ||
    inputs.annualRate !== initialRawInput.annualRate ||
    inputs.tenure !== initialRawInput.tenure ||
    inputs.tenureUnit !== initialRawInput.tenureUnit;

  return (
    <section className="emi-card" aria-label={title}>
      <div className="emi-header">
        <div>
          <h2 className="emi-title">{title}</h2>
          <p className="emi-subtitle">
            Estimate your monthly installment and total interest payable.
          </p>
        </div>
        {isDirty && (
          <button type="button" className="emi-reset-btn" onClick={handleReset}>
            Reset
          </button>
        )}
      </div>

      <div className="emi-grid">
        <div className="emi-inputs">
          {/* Loan Amount */}
          <div className="emi-field">
            <div className="emi-label-row">
              <label className="emi-label" htmlFor={amountId}>
                Loan Amount
              </label>
              <span className="emi-range-hints">
                Up to {formatCurrency(LOAN_LIMITS.amount.max, { whole: true })}
              </span>
            </div>
            <div className={`emi-input-wrap${errors.amount ? ' is-invalid' : ''}`}>
              <span className="emi-affix" aria-hidden="true">
                ₹
              </span>
              <input
                id={amountId}
                className="emi-input"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={inputs.amount}
                onChange={(e) => handleFieldChange('amount', e.target.value)}
                placeholder="e.g. 500000"
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={errors.amount ? amountErrId : undefined}
              />
            </div>
            <input
              type="range"
              className="emi-slider"
              aria-label="Loan amount slider"
              min={LOAN_LIMITS.amount.min}
              max={LOAN_LIMITS.amount.sliderMax}
              step={LOAN_LIMITS.amount.step}
              value={amountSliderVal}
              style={
                {
                  '--slider-pct': sliderPercent(
                    amountSliderVal,
                    LOAN_LIMITS.amount.min,
                    LOAN_LIMITS.amount.sliderMax,
                  ),
                } as CSSProperties
              }
              onChange={(e) => handleFieldChange('amount', e.target.value)}
            />
            <div className="emi-range-hints">
              <span>₹1K</span>
              <span>₹1 Cr (slider)</span>
            </div>
            {errors.amount && (
              <p id={amountErrId} className="emi-error" role="alert">
                {errors.amount}
              </p>
            )}
          </div>

          {/* Interest Rate */}
          <div className="emi-field">
            <div className="emi-label-row">
              <label className="emi-label" htmlFor={rateId}>
                Interest Rate (p.a.)
              </label>
              <span className="emi-range-hints">
                {LOAN_LIMITS.annualRate.min}% – {LOAN_LIMITS.annualRate.max}%
              </span>
            </div>
            <div className={`emi-input-wrap${errors.annualRate ? ' is-invalid' : ''}`}>
              <input
                id={rateId}
                className="emi-input"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={inputs.annualRate}
                onChange={(e) => handleFieldChange('annualRate', e.target.value)}
                placeholder="e.g. 10.5"
                aria-invalid={Boolean(errors.annualRate)}
                aria-describedby={errors.annualRate ? rateErrId : undefined}
              />
              <span className="emi-affix is-suffix" aria-hidden="true">
                %
              </span>
            </div>
            <input
              type="range"
              className="emi-slider"
              aria-label="Annual interest rate slider"
              min={LOAN_LIMITS.annualRate.min}
              max={LOAN_LIMITS.annualRate.sliderMax}
              step={LOAN_LIMITS.annualRate.step}
              value={rateSliderVal}
              style={
                {
                  '--slider-pct': sliderPercent(
                    rateSliderVal,
                    LOAN_LIMITS.annualRate.min,
                    LOAN_LIMITS.annualRate.sliderMax,
                  ),
                } as CSSProperties
              }
              onChange={(e) => handleFieldChange('annualRate', e.target.value)}
            />
            <div className="emi-range-hints">
              <span>0%</span>
              <span>30% (slider)</span>
            </div>
            {errors.annualRate && (
              <p id={rateErrId} className="emi-error" role="alert">
                {errors.annualRate}
              </p>
            )}
          </div>

          {/* Tenure */}
          <div className="emi-field">
            <div className="emi-label-row">
              <label className="emi-label" htmlFor={tenureId}>
                Loan Tenure
              </label>
              <div className="emi-unit-toggle" role="group" aria-label="Tenure unit">
                <button
                  type="button"
                  className="emi-unit-btn"
                  aria-pressed={inputs.tenureUnit === 'years'}
                  onClick={() => handleUnitChange('years')}
                >
                  Years
                </button>
                <button
                  type="button"
                  className="emi-unit-btn"
                  aria-pressed={inputs.tenureUnit === 'months'}
                  onClick={() => handleUnitChange('months')}
                >
                  Months
                </button>
              </div>
            </div>
            <div className={`emi-input-wrap${errors.tenure ? ' is-invalid' : ''}`}>
              <input
                id={tenureId}
                className="emi-input"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={inputs.tenure}
                onChange={(e) => handleFieldChange('tenure', e.target.value)}
                placeholder={inputs.tenureUnit === 'years' ? 'e.g. 5' : 'e.g. 60'}
                aria-invalid={Boolean(errors.tenure)}
                aria-describedby={errors.tenure ? tenureErrId : undefined}
              />
              <span className="emi-affix is-suffix" aria-hidden="true">
                {inputs.tenureUnit === 'years' ? 'Yrs' : 'Mos'}
              </span>
            </div>
            <input
              type="range"
              className="emi-slider"
              aria-label="Loan tenure slider"
              min={tenureLimits.min}
              max={tenureLimits.max}
              step={1}
              value={tenureSliderVal}
              style={
                {
                  '--slider-pct': sliderPercent(
                    tenureSliderVal,
                    tenureLimits.min,
                    tenureLimits.max,
                  ),
                } as CSSProperties
              }
              onChange={(e) => handleFieldChange('tenure', e.target.value)}
            />
            <div className="emi-range-hints">
              <span>
                {tenureLimits.min} {inputs.tenureUnit === 'years' ? 'Yr' : 'Mo'}
              </span>
              <span>
                {tenureLimits.max} {inputs.tenureUnit === 'years' ? 'Yrs' : 'Mos'}
              </span>
            </div>
            {errors.tenure && (
              <p id={tenureErrId} className="emi-error" role="alert">
                {errors.tenure}
              </p>
            )}
          </div>
        </div>

        {/* Summary Output */}
        <div
          className={`emi-summary${result ? '' : ' is-invalid'}`}
          aria-live="polite"
        >
          <div className="emi-hero">
            <p className="emi-hero-label">Monthly EMI</p>
            <p className="emi-hero-value">
              {result ? formatCurrency(result.monthlyEmi) : '—'}
            </p>
            <p className="emi-hero-meta">
              {result
                ? `for ${result.tenureMonths} ${result.tenureMonths === 1 ? 'month' : 'months'} at ${result.annualRate}% p.a.`
                : 'Fix the highlighted input(s) to calculate.'}
            </p>
          </div>

          <dl className="emi-breakdown-list">
            <div className="emi-breakdown-row">
              <dt>
                <span className="emi-dot is-principal" aria-hidden="true" />
                Principal Amount
              </dt>
              <dd>{result ? formatCurrency(result.principal) : '—'}</dd>
            </div>
            <div className="emi-breakdown-row">
              <dt>
                <span className="emi-dot is-interest" aria-hidden="true" />
                Total Interest
              </dt>
              <dd>{result ? formatCurrency(result.totalInterest) : '—'}</dd>
            </div>
            <div className="emi-breakdown-row is-total">
              <dt>Total Payment</dt>
              <dd>{result ? formatCurrency(result.totalPayment) : '—'}</dd>
            </div>
          </dl>

          <div className="emi-bar-section" aria-hidden={!result}>
            <div className="emi-bar-track">
              <div
                className="emi-bar-principal"
                style={{ width: `${result ? result.principalRatio : 0}%` }}
              />
              <div
                className="emi-bar-interest"
                style={{ width: `${result ? result.interestRatio : 0}%` }}
              />
            </div>
            <div className="emi-bar-legend">
              <span>
                Principal: {result ? `${result.principalRatio.toFixed(1)}%` : '—'}
              </span>
              <span>
                Interest: {result ? `${result.interestRatio.toFixed(1)}%` : '—'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Collapsible Yearly Amortization Schedule */}
      {result && (
        <div className="emi-schedule-wrap">
          <button
            type="button"
            className="emi-schedule-toggle"
            aria-expanded={showSchedule}
            onClick={() => setShowSchedule((prev) => !prev)}
          >
            <span aria-hidden="true">{showSchedule ? '▾' : '▸'}</span>
            {showSchedule ? 'Hide' : 'View'} yearly repayment schedule
          </button>

          {showSchedule && (
            <div className="emi-table-scroll">
              <table className="emi-table">
                <thead>
                  <tr>
                    <th scope="col">Year</th>
                    <th scope="col">Principal Paid</th>
                    <th scope="col">Interest Paid</th>
                    <th scope="col">Total Paid</th>
                    <th scope="col">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {result.yearlySchedule.map((row) => (
                    <tr key={row.year}>
                      <td>Year {row.year}</td>
                      <td>{formatCurrency(row.principalPaid)}</td>
                      <td>{formatCurrency(row.interestPaid)}</td>
                      <td>{formatCurrency(row.totalPaid)}</td>
                      <td>{formatCurrency(row.endingBalance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
