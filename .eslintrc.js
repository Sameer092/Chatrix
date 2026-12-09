module.exports = {
  root: true,
  extends: 'expo',
  ignorePatterns: ['node_modules/', '.expo/', 'dist/', 'supabase/functions/'],
  settings: {
    // Path aliases (@store, @components, …) are resolved by Babel, not by ESLint.
    'import/ignore': ['^@'],
  },
  rules: {
    'import/no-unresolved': 'off',
    // react-native ships Flow source, which this rule cannot parse.
    'import/namespace': 'off',
  },
  overrides: [
    {
      files: ['**/__tests__/**', '**/*.test.js'],
      env: { jest: true },
    },
  ],
};
