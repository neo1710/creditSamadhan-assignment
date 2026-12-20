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
  interestRatio: number; // 0..100
  yearlySchedule: YearlyBreakdownRow[];
}

export const LOAN_LIMITS = {
  amount: {
    min: 1_000,
    max: 100_000_000, // ₹10 Cr
    default: 500_000, // ₹5 Lakh
    step: 5_000,
    sliderMax: 10_000_000, // ₹1 Cr for smooth slider UX; manual input allows up to ₹10 Cr
    maxDecimals: 2,
  },
  annualRate: {
    min: 0,
    max: 50,
    default: 10.5,
    step: 0.1,
    sliderMax: 30,
    maxDecimals: 4,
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

const STRICT_DECIMAL_PATTERN = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;

const normalizeZero = (value: number): number => (value === 0 ? 0 : value);

const round2 = (value: number): number =>
  normalizeZero(Math.round((value + Number.EPSILON) * 100) / 100);

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const countFractionDigits = (raw: string): number => {
  const dotIndex = raw.indexOf('.');
  if (dotIndex === -1) return 0;
  return raw.length - dotIndex - 1;
};

type ParseResult =
  | { status: 'empty' }
  | { status: 'invalid' }
  | { status: 'overflow'; negative: boolean }
  | { status: 'ok'; value: number; fractionDigits: number };

/**
 * Parses a decimal number strictly, rejecting scientific notation (1e5),
 * hex/binary/octal literals (0x10, 0b10), Infinity, NaN, and stray characters.
 */
function parseStrictDecimal(raw: string): ParseResult {
  const trimmed = raw.trim();
  if (trimmed === '') return { status: 'empty' };
  if (!STRICT_DECIMAL_PATTERN.test(trimmed)) return { status: 'invalid' };

  const value = Number(trimmed);
  if (!Number.isFinite(value)) {
    return { status: 'overflow', negative: trimmed.startsWith('-') };
  }

  return {
    status: 'ok',
    value: normalizeZero(value),
    fractionDigits: countFractionDigits(trimmed),
  };
}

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
  const normalized = normalizeZero(value);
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
  const amountParsed = parseStrictDecimal(raw.amount);
  let amount = 0;
  if (amountParsed.status === 'empty') {
    errors.amount = 'Enter a loan amount.';
  } else if (amountParsed.status === 'invalid') {
    errors.amount = 'Loan amount must be a valid number.';
  } else if (amountParsed.status === 'overflow') {
    errors.amount = amountParsed.negative
      ? 'Loan amount must be greater than ₹0.'
      : `Maximum loan amount is ${formatCurrency(LOAN_LIMITS.amount.max, { whole: true })}.`;
  } else {
    amount = amountParsed.value;
    if (amount <= 0) {
      errors.amount = 'Loan amount must be greater than ₹0.';
    } else if (amount < LOAN_LIMITS.amount.min) {
      errors.amount = `Minimum loan amount is ${formatCurrency(LOAN_LIMITS.amount.min, { whole: true })}.`;
    } else if (amount > LOAN_LIMITS.amount.max) {
      errors.amount = `Maximum loan amount is ${formatCurrency(LOAN_LIMITS.amount.max, { whole: true })}.`;
    } else if (amountParsed.fractionDigits > LOAN_LIMITS.amount.maxDecimals) {
      errors.amount = `Enter an amount with up to ${LOAN_LIMITS.amount.maxDecimals} decimal places.`;
    }
  }

  // Annual Interest Rate
  const rateParsed = parseStrictDecimal(raw.annualRate);
  let annualRate = 0;
  if (rateParsed.status === 'empty') {
    errors.annualRate = 'Enter an annual interest rate.';
  } else if (rateParsed.status === 'invalid') {
    errors.annualRate = 'Interest rate must be a valid number.';
  } else if (rateParsed.status === 'overflow') {
    errors.annualRate = rateParsed.negative
      ? 'Interest rate cannot be negative.'
      : `Interest rate cannot exceed ${LOAN_LIMITS.annualRate.max}% p.a.`;
  } else {
    annualRate = rateParsed.value;
    if (annualRate < LOAN_LIMITS.annualRate.min) {
      errors.annualRate = 'Interest rate cannot be negative.';
    } else if (annualRate > LOAN_LIMITS.annualRate.max) {
      errors.annualRate = `Interest rate cannot exceed ${LOAN_LIMITS.annualRate.max}% p.a.`;
    } else if (rateParsed.fractionDigits > LOAN_LIMITS.annualRate.maxDecimals) {
      errors.annualRate = `Enter a rate with up to ${LOAN_LIMITS.annualRate.maxDecimals} decimal places.`;
    }
  }

  // Tenure
  const tenureParsed = parseStrictDecimal(raw.tenure);
  const limits =
    raw.tenureUnit === 'years' ? LOAN_LIMITS.tenureYears : LOAN_LIMITS.tenureMonths;
  const unitSingular = raw.tenureUnit === 'years' ? 'year' : 'month';
  let tenureValue = 0;

  if (tenureParsed.status === 'empty') {
    errors.tenure = `Enter the loan tenure in ${raw.tenureUnit}.`;
  } else if (tenureParsed.status === 'invalid') {
    errors.tenure = 'Tenure must be a valid number.';
  } else if (tenureParsed.status === 'overflow') {
    errors.tenure = tenureParsed.negative
      ? `Tenure must be at least 1 ${unitSingular}.`
      : `Tenure must be between ${limits.min} and ${limits.max} ${raw.tenureUnit}.`;
  } else {
    tenureValue = tenureParsed.value;
    if (tenureValue <= 0) {
      errors.tenure = `Tenure must be at least 1 ${unitSingular}.`;
    } else if (!Number.isInteger(tenureValue) || tenureParsed.fractionDigits > 0) {
      errors.tenure = `Enter a whole number of ${raw.tenureUnit}.`;
    } else if (tenureValue < limits.min || tenureValue > limits.max) {
      errors.tenure = `Tenure must be between ${limits.min} and ${limits.max} ${raw.tenureUnit}.`;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { errors, parsed: null };
  }

  const tenureMonths = raw.tenureUnit === 'years' ? tenureValue * 12 : tenureValue;
  return {
    errors,
    parsed: {
      amount: normalizeZero(amount),
      annualRate: normalizeZero(annualRate),
      tenureMonths,
    },
  };
}

/**
 * Generates a year-by-year amortization summary using the reducing-balance method.
 * The final month absorbs any rounding residue so endingBalance settles to exactly ₹0.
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
    const interest = Math.max(0, balance * monthlyRate);
    const isFinalMonth = month === tenureMonths;
    const principalPaid = isFinalMonth
      ? balance
      : clamp(rawEmi - interest, 0, balance);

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
 * - Handles 0% interest (EMI = P / n) without division by zero.
 * - Uses expm1/log1p for numerical stability on very small interest rates.
 */
export function calculateEmi(input: LoanInput): EmiResult {
  const principal = round2(input.amount);
  const annualRate = normalizeZero(input.annualRate);
  const { tenureMonths } = input;
  const monthlyRate = annualRate / (12 * 100);

  let rawEmi: number;
  if (monthlyRate === 0) {
    rawEmi = principal / tenureMonths;
  } else {
    // Equivalent to (1 + r)^n - 1, avoiding floating-point cancellation when r is tiny
    const compoundMinusOne = Math.expm1(tenureMonths * Math.log1p(monthlyRate));
    if (compoundMinusOne === 0) {
      rawEmi = principal / tenureMonths;
    } else {
      const factor = 1 + compoundMinusOne;
      rawEmi = (principal * monthlyRate * factor) / compoundMinusOne;
    }
  }

  const totalPaymentRaw = rawEmi * tenureMonths;
  const monthlyEmi = round2(rawEmi);
  const totalPayment = round2(totalPaymentRaw);
  const totalInterest = Math.max(0, round2(totalPayment - principal));

  const principalRatio =
    totalPayment > 0 ? clamp(round2((principal / totalPayment) * 100), 0, 100) : 100;
  const interestRatio = clamp(round2(100 - principalRatio), 0, 100);

  const yearlySchedule = buildYearlySchedule(
    principal,
    monthlyRate,
    tenureMonths,
    rawEmi,
  );

  return {
    principal,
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
