import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'storage.rules'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
