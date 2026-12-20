import { createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { EmiCalculator } from './components/EmiCalculator';
import calculatorStyles from './components/EmiCalculator.css?inline';
import { type EmiResult, type TenureUnit } from './utils/emi';

const TAG_NAME = 'loan-emi-calculator';

function parsePositiveNumberAttr(value: string | null): number | undefined {
  if (value === null || value.trim() === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseTenureUnitAttr(value: string | null): TenureUnit | undefined {
  if (value === 'years' || value === 'months') return value;
  return undefined;
}

/**
 * Native Web Component wrapper (<loan-emi-calculator>) backed by React inside Shadow DOM.
 * Supports attributes: title, amount, rate, tenure, tenure-unit
 * Emits CustomEvent('emi-change') with the latest EmiResult (or null when invalid).
 */
export class LoanEmiCalculatorElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return ['title', 'amount', 'rate', 'tenure', 'tenure-unit'];
  }

  private root: Root | null = null;
  private mountPoint: HTMLDivElement | null = null;

  connectedCallback(): void {
    if (!this.shadowRoot) {
      const shadow = this.attachShadow({ mode: 'open' });

      const styleEl = document.createElement('style');
      styleEl.textContent = calculatorStyles;
      shadow.appendChild(styleEl);

      this.mountPoint = document.createElement('div');
      shadow.appendChild(this.mountPoint);
    }

    if (this.mountPoint && !this.root) {
      this.root = createRoot(this.mountPoint);
    }

    this.renderComponent();
  }

  attributeChangedCallback(): void {
    if (this.root) {
      this.renderComponent();
    }
  }

  disconnectedCallback(): void {
    this.root?.unmount();
    this.root = null;
  }

  private readonly handleEmiChange = (result: EmiResult | null): void => {
    this.dispatchEvent(
      new CustomEvent<EmiResult | null>('emi-change', {
        detail: result,
        bubbles: true,
        composed: true,
      }),
    );
  };

  private renderComponent(): void {
    if (!this.root) return;

    this.root.render(
      createElement(EmiCalculator, {
        title: this.getAttribute('title') || undefined,
        initialAmount: parsePositiveNumberAttr(this.getAttribute('amount')),
        initialRate: parsePositiveNumberAttr(this.getAttribute('rate')),
        initialTenure: parsePositiveNumberAttr(this.getAttribute('tenure')),
        initialTenureUnit: parseTenureUnitAttr(this.getAttribute('tenure-unit')),
        onEmiChange: this.handleEmiChange,
      }),
    );
  }
}

export function registerLoanEmiCalculator(): void {
  if (typeof window !== 'undefined' && !customElements.get(TAG_NAME)) {
    customElements.define(TAG_NAME, LoanEmiCalculatorElement);
  }
}

registerLoanEmiCalculator();
