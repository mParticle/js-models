'use strict';
const gts = require('gts');

module.exports = [
    { ignores: ['**/dist/', '**/node_modules/', '**/tests/', '**/*.config.js'] },
    ...gts,
    {
        files: ['scripts/**/*.js'],
        languageOptions: {
            sourceType: 'commonjs',
            globals: {
                __dirname: 'readonly',
                console: 'readonly',
                process: 'readonly',
                require: 'readonly',
            },
        },
    },
    {
        rules: {
            'no-prototype-builtins': 'off',
            '@typescript-eslint/no-explicit-any': 'off',
            '@typescript-eslint/no-unused-vars': 'off',
        },
    },
];
