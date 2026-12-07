/** Цвета берутся из CSS-переменных (см. src/styles.css), поэтому тёмная тема работает без dark:-вариантов. */
const c = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;
module.exports = {
  content: ['./src/**/*.{js,html}'],
  theme: {
    extend: {
      colors: {
        bg: c('bg'), surface: c('surface'), surface2: c('surface2'),
        ink: c('ink'), ink2: c('ink2'), line: c('line'),
        brand: c('brand'), amber: c('amber'), amberink: c('amberink'), alpine: c('alpine'), glacier: c('glacier'),
        ok: c('ok'), warn: c('warn'), crit: c('crit'), night: c('night'),
      },
      fontFamily: {
        display: ['"Sofia Sans Condensed"', '"Arial Narrow"', 'Arial', 'sans-serif'],
        body: ['"Golos Text"', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      boxShadow: { card: '0 1px 2px rgb(10 30 60 / .06), 0 8px 24px -12px rgb(10 30 60 / .18)' },
    },
  },
  plugins: [],
};
