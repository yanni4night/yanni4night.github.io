import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import globals from 'globals'

export default [
  {
    // Paths excluded from linting. Overlaps .prettierignore / .gitignore by
    // coincidence: lint, format, and VCS each have their own scope.
    ignores: ['node_modules/**', '_site/**', 'public/**', '.deploy*/**'],
  },
  js.configs.recommended,
  prettier,
  {
    languageOptions: {
      ecmaVersion: 'latest',
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
  },
]
