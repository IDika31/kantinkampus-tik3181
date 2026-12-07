import js from '@eslint/js';
import globals from 'globals';
export default [
  { ignores: ['node_modules/**', '.local/**', '.venv/**', 'docs/bukti/**'] },
  js.configs.recommended,
  { files: ['**/*.mjs'], languageOptions: { ecmaVersion: 2025, sourceType: 'module', globals: { ...globals.node } },
    rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_' }] } },
];
