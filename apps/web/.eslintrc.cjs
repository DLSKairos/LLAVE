module.exports = {
  env: {
    browser: true,
    es2022: true,
    node: false,
  },
  parserOptions: {
    ecmaFeatures: { jsx: true },
  },
  plugins: ['react-hooks', 'react-refresh'],
  extends: ['plugin:react-hooks/recommended'],
  rules: {
    'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
  },
  ignorePatterns: ['dist', 'dev-dist'],
};
