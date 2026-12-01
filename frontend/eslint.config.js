// Regras verificáveis do guia de código (AGENTS.md). Mesmos limites do backend,
// com componentes React até 60 linhas (JSX é declarativo e mais "alto").
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  jsxA11y.flatConfigs.recommended,
  prettier,
  {
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
      'max-params': ['error', 4],
      complexity: ['error', 8],
      'max-depth': ['error', 3],
      'max-lines': ['error', { max: 250, skipBlankLines: true, skipComments: true }],
      'no-console': 'error',
      eqeqeq: 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      // A API só pode ser chamada pela camada de serviço (etapa 6 da atividade).
      'no-restricted-globals': [
        'error',
        {
          name: 'fetch',
          message: 'Use src/servicos/respira.ts; fetch só em src/servicos/cliente-http.ts.',
        },
      ],
    },
  },
  {
    files: ['src/servicos/cliente-http.ts', 'test/**'],
    rules: { 'no-restricted-globals': 'off', 'max-lines-per-function': 'off' },
  },
);
