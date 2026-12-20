export type TenureUnit = 'years' | 'months';

export interface LoanInputRaw {
  amount: string;
  annualRate: string;
  tenure: string;
  tenureUnit: TenureUnit;
}

export interface LoanInput {
  amount: number;
  annualRate: number;
  tenureMonths: number;
}

export interface ValidationErrors {
  amount?: string;
  annualRate?: string;
  tenure?: string;
}

export interface YearlyBreakdownRow {
  year: number;
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  endingBalance: number;
}

export interface EmiResult {
  principal: number;
  annualRate: number;
  tenureMonths: number;
  monthlyEmi: number;
  totalInterest: number;
  totalPayment: number;
  principalRatio: number; // 0..100
  interestRatio: number;  // 0..100
  yearlySchedule: YearlyBreakdownRow[];
}

export const LOAN_LIMITS = {
  amount: {
    min: 1_000,
    max: 100_000_000, // ₹10 Cr
    default: 500_000, // ₹5 Lakh
    step: 5_000,
    sliderMax: 10_000_000, // ₹1 Cr for smooth slider UX; manual input allows up to ₹10 Cr
  },
  annualRate: {
    min: 0,
    max: 50,
    default: 10.5,
    step: 0.1,
    sliderMax: 30,
  },
  tenureYears: {
    min: 1,
    max: 30,
    default: 5,
  },
  tenureMonths: {
    min: 1,
    max: 360,
    default: 60,
  },
} as const;

export const DEFAULT_RAW_INPUT: LoanInputRaw = {
  amount: String(LOAN_LIMITS.amount.default),
  annualRate: String(LOAN_LIMITS.annualRate.default),
  tenure: String(LOAN_LIMITS.tenureYears.default),
  tenureUnit: 'years',
};

const round2 = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

const parseStrictNumber = (raw: string): number => {
  const trimmed = raw.trim();
  if (trimmed === '') return Number.NaN;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
};

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatCurrency(value: number, options?: { whole?: boolean }): string {
  if (!Number.isFinite(value)) return '₹0';
  const normalized = Object.is(value, -0) ? 0 : value;
  return options?.whole
    ? inrWholeFormatter.format(normalized)
    : inrFormatter.format(normalized);
}

/**
 * Validates raw string inputs and returns field-level errors alongside parsed values when valid.
 */
export function validateLoanInputs(raw: LoanInputRaw): {
  errors: ValidationErrors;
  parsed: LoanInput | null;
} {
  const errors: ValidationErrors = {};

  // Loan Amount
  const amount = parseStrictNumber(raw.amount);
  if (raw.amount.trim() === '') {
    errors.amount = 'Enter a loan amount.';
  } else if (Number.isNaN(amount)) {
    errors.amount = 'Loan amount must be a valid number.';
  } else if (amount <= 0) {
    errors.amount = 'Loan amount must be greater than ₹0.';
  } else if (amount < LOAN_LIMITS.amount.min) {
    errors.amount = `Minimum loan amount is ${formatCurrency(LOAN_LIMITS.amount.min, { whole: true })}.`;
  } else if (amount > LOAN_LIMITS.amount.max) {
    errors.amount = `Maximum loan amount is ${formatCurrency(LOAN_LIMITS.amount.max, { whole: true })}.`;
  }

  // Annual Interest Rate
  const annualRate = parseStrictNumber(raw.annualRate);
  if (raw.annualRate.trim() === '') {
    errors.annualRate = 'Enter an annual interest rate.';
  } else if (Number.isNaN(annualRate)) {
    errors.annualRate = 'Interest rate must be a valid number.';
  } else if (annualRate < LOAN_LIMITS.annualRate.min) {
    errors.annualRate = 'Interest rate cannot be negative.';
  } else if (annualRate > LOAN_LIMITS.annualRate.max) {
    errors.annualRate = `Interest rate cannot exceed ${LOAN_LIMITS.annualRate.max}% p.a.`;
  }

  // Tenure
  const tenureValue = parseStrictNumber(raw.tenure);
  const limits =
    raw.tenureUnit === 'years' ? LOAN_LIMITS.tenureYears : LOAN_LIMITS.tenureMonths;
  const unitLabel = raw.tenureUnit === 'years' ? 'year' : 'month';

  if (raw.tenure.trim() === '') {
    errors.tenure = `Enter the loan tenure in ${raw.tenureUnit}.`;
  } else if (Number.isNaN(tenureValue)) {
    errors.tenure = 'Tenure must be a valid number.';
  } else if (tenureValue <= 0) {
    errors.tenure = 'Tenure must be at least 1 ' + unitLabel + '.';
  } else if (!Number.isInteger(tenureValue)) {
    errors.tenure = `Enter a whole number of ${raw.tenureUnit}.`;
  } else if (tenureValue < limits.min || tenureValue > limits.max) {
    errors.tenure = `Tenure must be between ${limits.min} and ${limits.max} ${raw.tenureUnit}.`;
  }

  if (Object.keys(errors).length > 0) {
    return { errors, parsed: null };
  }

  const tenureMonths = raw.tenureUnit === 'years' ? tenureValue * 12 : tenureValue;
  return {
    errors,
    parsed: {
      amount,
      annualRate,
      tenureMonths,
    },
  };
}

/**
 * Generates a year-by-year amortization summary using the reducing-balance method.
 */
export function buildYearlySchedule(
  principal: number,
  monthlyRate: number,
  tenureMonths: number,
  rawEmi: number,
): YearlyBreakdownRow[] {
  const rows: YearlyBreakdownRow[] = [];
  let balance = principal;
  let yearPrincipal = 0;
  let yearInterest = 0;

  for (let month = 1; month <= tenureMonths; month++) {
    const interest = balance * monthlyRate;
    const isFinalMonth = month === tenureMonths;
    const principalPaid = isFinalMonth ? balance : Math.min(balance, rawEmi - interest);

    yearPrincipal += principalPaid;
    yearInterest += interest;
    balance = isFinalMonth ? 0 : Math.max(0, balance - principalPaid);

    if (month % 12 === 0 || isFinalMonth) {
      const year = Math.ceil(month / 12);
      const roundedPrincipal = round2(yearPrincipal);
      const roundedInterest = round2(yearInterest);

      rows.push({
        year,
        principalPaid: roundedPrincipal,
        interestPaid: roundedInterest,
        totalPaid: round2(roundedPrincipal + roundedInterest),
        endingBalance: round2(balance),
      });

      yearPrincipal = 0;
      yearInterest = 0;
    }
  }

  return rows;
}

/**
 * Computes monthly EMI, total interest, total payment, ratios, and yearly breakdown.
 * Explicitly handles the 0% interest case (EMI = P / n) to avoid division by zero.
 */
export function calculateEmi(input: LoanInput): EmiResult {
  const { amount: principal, annualRate, tenureMonths } = input;
  const monthlyRate = annualRate / (12 * 100);

  let rawEmi: number;
  if (monthlyRate === 0) {
    rawEmi = principal / tenureMonths;
  } else {
    const factor = Math.pow(1 + monthlyRate, tenureMonths);
    rawEmi = (principal * monthlyRate * factor) / (factor - 1);
  }

  const totalPaymentRaw = rawEmi * tenureMonths;
  const monthlyEmi = round2(rawEmi);
  const totalPayment = round2(totalPaymentRaw);
  const totalInterest = Math.max(0, round2(totalPayment - principal));

  const principalRatio =
    totalPayment > 0 ? round2((principal / totalPayment) * 100) : 100;
  const interestRatio = round2(100 - principalRatio);

  const yearlySchedule = buildYearlySchedule(
    principal,
    monthlyRate,
    tenureMonths,
    rawEmi,
  );

  return {
    principal: round2(principal),
    annualRate,
    tenureMonths,
    monthlyEmi,
    totalInterest,
    totalPayment,
    principalRatio,
    interestRatio,
    yearlySchedule,
  };
}
