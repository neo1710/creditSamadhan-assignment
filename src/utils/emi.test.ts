import { describe, expect, it } from 'vitest';
import { calculateEmi, formatCurrency, validateLoanInputs } from './emi';

describe('validateLoanInputs', () => {
  it('accepts valid inputs in years and converts tenure to months', () => {
    const { errors, parsed } = validateLoanInputs({
      amount: '500000',
      annualRate: '10.5',
      tenure: '5',
      tenureUnit: 'years',
    });

    expect(errors).toEqual({});
    expect(parsed).toEqual({
      amount: 500000,
      annualRate: 10.5,
      tenureMonths: 60,
    });
  });

  it('accepts valid inputs in months and allows 0% interest rate', () => {
    const { errors, parsed } = validateLoanInputs({
      amount: '120000',
      annualRate: '0',
      tenure: '12',
      tenureUnit: 'months',
    });

    expect(errors).toEqual({});
    expect(parsed).toEqual({
      amount: 120000,
      annualRate: 0,
      tenureMonths: 12,
    });
  });

  it('returns clear errors for empty inputs', () => {
    const { errors, parsed } = validateLoanInputs({
      amount: '   ',
      annualRate: '',
      tenure: '',
      tenureUnit: 'years',
    });

    expect(parsed).toBeNull();
    expect(errors.amount).toBe('Enter a loan amount.');
    expect(errors.annualRate).toBe('Enter an annual interest rate.');
    expect(errors.tenure).toBe('Enter the loan tenure in years.');
  });

  it('rejects negative, zero, non-numeric, and out-of-range values', () => {
    expect(
      validateLoanInputs({
        amount: '-5000',
        annualRate: '-2',
        tenure: '0',
        tenureUnit: 'years',
      }).errors,
    ).toEqual({
      amount: 'Loan amount must be greater than ₹0.',
      annualRate: 'Interest rate cannot be negative.',
      tenure: 'Tenure must be at least 1 year.',
    });

    expect(
      validateLoanInputs({
        amount: '500',
        annualRate: '60',
        tenure: '3.5',
        tenureUnit: 'years',
      }).errors,
    ).toEqual({
      amount: 'Minimum loan amount is ₹1,000.',
      annualRate: 'Interest rate cannot exceed 50% p.a.',
      tenure: 'Enter a whole number of years.',
    });

    expect(
      validateLoanInputs({
        amount: '200000000',
        annualRate: 'abc',
        tenure: '400',
        tenureUnit: 'months',
      }).errors,
    ).toEqual({
      amount: 'Maximum loan amount is ₹10,00,00,000.',
      annualRate: 'Interest rate must be a valid number.',
      tenure: 'Tenure must be between 1 and 360 months.',
    });
  });
});

describe('calculateEmi', () => {
  it('computes accurate EMI, total interest, and total payment for a standard loan', () => {
    const result = calculateEmi({
      amount: 500000,
      annualRate: 10.5,
      tenureMonths: 60,
    });

    expect(result.monthlyEmi).toBeCloseTo(10746.95, 2);
    expect(result.totalPayment).toBeCloseTo(644817.01, 2);
    expect(result.totalInterest).toBeCloseTo(144817.01, 2);
    expect(result.principalRatio + result.interestRatio).toBeCloseTo(100, 2);
    expect(result.yearlySchedule).toHaveLength(5);
    expect(result.yearlySchedule[4].endingBalance).toBe(0);
  });

  it('handles 0% annual interest rate without division by zero', () => {
    const result = calculateEmi({
      amount: 120000,
      annualRate: 0,
      tenureMonths: 12,
    });

    expect(result.monthlyEmi).toBe(10000);
    expect(result.totalInterest).toBe(0);
    expect(result.totalPayment).toBe(120000);
    expect(result.principalRatio).toBe(100);
    expect(result.interestRatio).toBe(0);
    expect(result.yearlySchedule).toHaveLength(1);
    expect(result.yearlySchedule[0].endingBalance).toBe(0);
  });

  it('produces consistent totals for partial final year in amortization schedule', () => {
    const result = calculateEmi({
      amount: 100000,
      annualRate: 12,
      tenureMonths: 18,
    });

    expect(result.yearlySchedule).toHaveLength(2);
    expect(result.yearlySchedule[1].endingBalance).toBe(0);

    const sumPrincipal = result.yearlySchedule.reduce(
      (sum, row) => sum + row.principalPaid,
      0,
    );
    expect(sumPrincipal).toBeCloseTo(100000, 1);
  });
});

describe('formatCurrency', () => {
  it('formats numbers using Indian numbering system', () => {
    expect(formatCurrency(500000)).toBe('₹5,00,000');
    expect(formatCurrency(10746.95)).toBe('₹10,746.95');
    expect(formatCurrency(-0)).toBe('₹0');
  });
});
