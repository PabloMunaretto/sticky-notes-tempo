import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

function layer(glob, forbidden) {
  return {
    files: [glob],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: forbidden, message: `Not allowed in ${glob}` }] },
      ],
    },
  };
}

export default defineConfig(
  { ignores: ['dist', 'dist-perf', 'coverage', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  reactHooks.configs.flat.recommended,
  {
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
    },
  },
  // Layering: the domain is pure, the engine knows no app code, the UI never touches storage.
  layer('src/notes/**', ['react', 'react-dom', '**/ui/**', '**/persistence/**']),
  layer('src/lib/**', ['**/notes/**', '**/ui/**', '**/persistence/**']),
  layer('src/ui/**', ['**/persistence/**']),
  {
    files: ['**/*.{js,mjs}'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: { ...globals.node } },
  },
);
