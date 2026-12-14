import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Usamos <img> local estático con lazy loading para evitar inline styles (style="color:transparent")
      // y mantener una política CSP estricta sin 'unsafe-inline' en OWASP ZAP.
      '@next/next/no-img-element': 'off',
    },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
    'security-reports/**',
    'next-env.d.ts',
  ]),
]);

export default eslintConfig;
