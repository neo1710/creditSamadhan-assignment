# Loan EMI Calculator

A clean, reusable **Loan EMI Calculator** built with **React + TypeScript** and also packaged as a standalone native **Web Component** (`<loan-emi-calculator>`) with Shadow DOM style isolation.

## Features

- **Inputs** for Loan Amount (`₹`), Annual Interest Rate (`% p.a.`), and Tenure (toggleable between **Years** and **Months**), each with synchronized range sliders.
- **Real-time Input Validation** with inline accessible error messages (`role="alert"`, `aria-invalid`):
  - **Loan Amount:** required, strict decimal (up to 2 decimal places), `₹1,000` to `₹10,00,00,000` (slider covers `₹1K – ₹1 Cr`).
  - **Interest Rate:** required, strict decimal (up to 4 decimal places), `0%` to `50%` p.a. (explicitly supports `0%` without division by zero and uses `expm1`/`log1p` for numerical stability on tiny rates).
  - **Tenure:** required, whole number, `1 – 30` years or `1 – 360` months.
  - Rejects scientific notation (`1e5`), hex/binary literals (`0x10`), `Infinity`/`NaN`, standalone signs/dots, `-0` for amount/tenure, and digit overflow strings.
- **Outputs:**
  - **Monthly EMI**
  - **Total Interest Payable**
  - **Principal Amount & Total Payment**
  - Visual **Principal vs. Interest breakdown bar**
  - Collapsible **yearly repayment schedule**
- **Two ways to use it:** directly as a React component (`<EmiCalculator />`) or as a framework-agnostic Custom Element (`<loan-emi-calculator>`).
- **Accessible & responsive** layout using Indian numbering (`en-IN` / `₹`).

## Calculation Formula

Uses the standard reducing-balance EMI formula where `P` is principal, `r = annualRate / (12 * 100)` is the monthly interest rate, and `n` is tenure in months:

```text
If r > 0:  EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
If r = 0:  EMI = P / n

Total Payment  = EMI * n
Total Interest = Total Payment - P
```

Output values are rounded to 2 decimal places (`round2`). The final month in the yearly amortization schedule absorbs any residual rounding difference so the ending balance reaches `₹0`.

## Project Structure

```text
src/
├── utils/
│   ├── emi.ts              # Pure validation, EMI math, formatting & yearly schedule
│   └── emi.test.ts         # Unit tests (Vitest)
├── components/
│   ├── EmiCalculator.tsx   # Reusable React component
│   └── EmiCalculator.css   # Self-contained styles (also inlined into Shadow DOM)
├── web-component.ts        # <loan-emi-calculator> Custom Element wrapper
├── App.tsx                 # Minimal demo shell
└── main.tsx                # App entry & custom element registration
```

## Getting Started

```bash
npm install
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite dev server |
| `npm test` | Run unit tests with Vitest |
| `npm run typecheck` | Type-check with TypeScript |
| `npm run build` | Build the demo web app (`dist/`) |
| `npm run build:wc` | Build the standalone Web Component bundle (`dist-wc/`) |

## Using as a Web Component

After running `npm run build:wc`:

```html
<loan-emi-calculator
  title="Personal Loan EMI"
  amount="500000"
  rate="10.5"
  tenure="5"
  tenure-unit="years"
></loan-emi-calculator>

<script type="module" src="./dist-wc/loan-emi-calculator.js"></script>
<script>
  document
    .querySelector('loan-emi-calculator')
    .addEventListener('emi-change', (event) => {
      console.log('Latest EMI result:', event.detail); // null when invalid
    });
</script>
```
