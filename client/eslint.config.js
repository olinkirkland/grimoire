import js from '@eslint/js';
import vue from 'eslint-plugin-vue';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

// Rules that catch mistakes. Formatting is Prettier's job.
export default defineConfig(
    globalIgnores(['dist/', 'public/']),
    { linterOptions: { reportUnusedDisableDirectives: 'error' } },
    js.configs.recommended,
    tseslint.configs.recommended,
    vue.configs['flat/essential'],
    {
        files: ['src/**/*.ts', 'src/**/*.vue'],
        languageOptions: {
            parserOptions: {
                parser: tseslint.parser,
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
                extraFileExtensions: ['.vue']
            }
        },
        rules: {
            '@typescript-eslint/await-thenable': 'error',
            '@typescript-eslint/no-floating-promises': 'error',
            '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: false }],
            '@typescript-eslint/no-non-null-assertion': 'error',
            // `_name` marks a value left out on purpose, as in `const { gone: _gone, ...rest } = item`.
            '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
            // vue-tsc finds undefined names, and knows the browser's.
            'no-undef': 'off',
            // The `ui/` components are named `Button`, `Modal` and so on.
            'vue/multi-word-component-names': 'off'
        }
    },
    {
        // Tests edit raw JSON freely and know what they mounted.
        files: ['src/**/*.test.ts', 'src/test/**/*.ts'],
        rules: {
            '@typescript-eslint/no-explicit-any': 'off',
            '@typescript-eslint/no-non-null-assertion': 'off'
        }
    }
);
