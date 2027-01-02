/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
    // Nested rules of the templates are unknown to iPhone 6s/7 (iOS 15) and Chrome before 112:
    // there every template lost its look. Tailwind unfolds only files with its own directives.
    'postcss-nesting': {},
  },
}

export default config
