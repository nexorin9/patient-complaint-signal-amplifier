import js from '@eslint/js';

export default [
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        process: 'readonly',
        console: 'readonly',
        require: 'readonly',
        module: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        setTimeout: 'readonly',
        setInterval: 'readonly',
        clearTimeout: 'readonly',
        clearInterval: 'readonly',
        // Jest globals
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        // Node.js globals
        Buffer: 'readonly',
        URL: 'readonly',
        URLSearchParams: 'readonly',
      },
    },
    rules: {
      'no-unused-vars': 'warn',
      'no-console': 'off',
      semi: ['error', 'always'],
      quotes: ['warn', 'single'],
      'no-mixed-spaces-and-tabs': 'error',
      'no-trailing-spaces': 'warn',
      'eol-last': ['warn', 'unix'],
      'space-before-blocks': ['warn', 'always'],
      'space-infix-ops': 'warn',
      'key-spacing': ['warn', {
        beforeColon: false,
        afterColon: true,
      }],
      'no-prototype-builtins': 'warn',
    },
    ignores: [
      'node_modules/',
      'logs/',
      'data/',
      'coverage/',
      'dist/',
      'build/',
      '.cache/',
      '.eslintrc.js',
    ],
  },
];
