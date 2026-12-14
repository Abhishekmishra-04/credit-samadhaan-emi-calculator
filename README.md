# Loan EMI Calculator

A reusable, accessible React + TypeScript Loan EMI Calculator component built with Vite and CSS Modules, with zero external UI dependencies.

## Overview

`LoanEmiCalculator` computes monthly Equated Monthly Installments (EMI), total interest payable, and total payment in Indian Rupees (`₹`) using `Intl.NumberFormat('en-IN')`. All pure math and validation rules live in `src/utils/emi.ts`, cleanly separated from the React UI.

## Features

- Live calculation of **Monthly EMI**, **Total Interest Payable**, and **Total Payment** with a lender disclaimer note.
- **Year-wise Amortization Schedule** table showing annual principal paid, interest paid, total payment, and closing balance.
- Tenure unit toggle between **Years** (1–30) and **Months** (1–360) with automatic conversion.
- Range sliders synced with numeric text inputs, a **Reset** button, a **Light / Dark** theme toggle bar, and a Principal vs. Interest visual breakdown bar.
- Inline, field-specific error messages on blur and on change; results stay hidden whenever any field is invalid.
- Non-numeric character blocking while still handling empty, negative, and huge values safely.
- Reusable component API accepting `defaultAmount`, `defaultRate`, `defaultTenure`, `defaultTenureUnit`, `defaultTheme`, `onChange`, and `onThemeChange`.
- Accessible markup: `<label htmlFor>`, `aria-invalid`, `aria-describedby`, `role="alert"`, `aria-live="polite"`, keyboard support, and `:focus-visible` states.

## Setup & Run Commands

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## How to Run Tests

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

## EMI Formula

$$\text{EMI} = \frac{P \times r \times (1 + r)^n}{(1 + r)^n - 1}$$

Where:
- $P$ = Principal loan amount (`₹`)
- $r$ = Monthly interest rate = $\text{annual rate} / 12 / 100$
- $n$ = Loan tenure in months

When the annual interest rate is `0%`, the calculator uses:

$$\text{EMI} = \frac{P}{n}$$

Displayed rupee amounts are rounded to the nearest integer with `Math.round` and formatted using `Intl.NumberFormat('en-IN')`.

## Validation Rules

| Field | Rules |
| --- | --- |
| **Loan Amount** | Required, numeric, `₹10,000` to `₹10,00,00,000` |
| **Annual Interest Rate** | Required, numeric, `0` to `40`, up to 2 decimal places |
| **Loan Tenure** | Required, whole number, `1` to `30` years (or `1` to `360` months) |

## Assumptions

- Switching tenure from **Years** to **Months** multiplies a valid integer tenure by `12` (e.g., `20` years -> `240` months); switching from **Months** to **Years** rounds to the nearest whole year clamped to at least `1` year.
- Total payment is computed from the unrounded monthly EMI (`exactEmi * n`) before rounding to the nearest rupee so that `0%` interest loans preserve `totalPayment === principal` and `totalInterest === 0`.
- Default component values when props are omitted: `defaultAmount = 1_000_000`, `defaultRate = 8.5`, `defaultTenure = 20`, `defaultTenureUnit = 'years'`.

## Deployment (Vercel / CodeSandbox)

- **Vercel**: Push the repository to GitHub/GitLab/Bitbucket and import it in Vercel. Vercel auto-detects Vite (`Build Command: npm run build`, `Output Directory: dist`). Alternatively, run `npx vercel` from the project root.
- **CodeSandbox**: Import the GitHub repository in CodeSandbox (or upload the folder as a Vite + React + TypeScript sandbox). CodeSandbox runs `npm install` and starts `npm run dev` automatically.

