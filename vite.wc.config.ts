import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: {
    outDir: 'dist-wc',
    lib: {
      entry: 'src/web-component.ts',
      name: 'LoanEmiCalculator',
      fileName: 'loan-emi-calculator',
      formats: ['es', 'umd'],
    },
  },
});
