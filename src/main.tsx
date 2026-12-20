import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { registerLoanEmiCalculator } from './web-component';

// Also registers <loan-emi-calculator> for direct Web Component usage in the DOM
registerLoanEmiCalculator();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
