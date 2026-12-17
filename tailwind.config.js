/** @type {import('tailwindcss').Config} */
/*
 * Identidade wuxia (ver DESIGN.md): papel, preto-tinta quente esverdeado e
 * vermelhão como ÚNICA cor saturada, em dose mínima. As escalas padrão do
 * Tailwind são remapeadas para esse sistema — slate vira tinta/papel,
 * amber (antigo dourado de ação) vira vermelhão, teal vira cinza-tinta
 * esverdeado quieto. Assim nenhuma tela escapa da atmosfera.
 */
const tinta = {
  50: '#F3EFE2', 100: '#F4EFE1', 200: '#E7DFCB', 300: '#D9D2BF',
  400: '#A9A48F', 500: '#8A8776', 600: '#6F6D64', 700: '#3A3C33',
  800: '#23251E', 900: '#171913', 950: '#12140F',
};
const vermelhao = {
  50: '#FBE9E4', 100: '#F6CFC4', 200: '#EFA08D', 300: '#E87A61',
  400: '#E85A40', 500: '#E8422E', 600: '#D63A26', 700: '#B02E1E',
  800: '#8A2417', 900: '#5E1A10', 950: '#3A100A',
};
// Antigo teal de destaque: agora rótulo quieto em cinza-tinta esverdeado.
const quieto = {
  50: '#EFF0E6', 100: '#E2E4D2', 200: '#C9CCB2', 300: '#A9AD8F',
  400: '#8A8E70', 500: '#6F7358', 600: '#575B45', 700: '#424536',
  800: '#2E3126', 900: '#1E2019', 950: '#14160F',
};
module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        universo: {
          profundo: 'rgb(var(--uh-profundo-rgb) / <alpha-value>)',
          fundo: 'rgb(var(--uh-fundo-rgb) / <alpha-value>)',
          veu: 'rgb(var(--uh-veu-rgb) / <alpha-value>)',
          'superficie-baixa': 'rgb(var(--uh-superficie-baixa-rgb) / <alpha-value>)',
          painel: 'rgb(var(--uh-painel-rgb) / <alpha-value>)',
          superficie: 'rgb(var(--uh-superficie-rgb) / <alpha-value>)',
          'superficie-alta': 'rgb(var(--uh-superficie-alta-rgb) / <alpha-value>)',
          sobreposicao: 'rgb(var(--uh-sobreposicao-rgb) / <alpha-value>)',
          papel: '#EFE9D8',
          'papel-claro': '#F3EFE2',
          tinta: '#12140F',
          vermelhao: '#E8422E',
          taupe: '#D9D2BF',
        },
        slate: tinta, gray: tinta, zinc: tinta, neutral: tinta, stone: tinta,
        amber: vermelhao, orange: vermelhao, rose: vermelhao, red: vermelhao,
        teal: quieto, emerald: quieto, green: quieto, cyan: quieto,
        blue: tinta, indigo: tinta, violet: tinta, purple: tinta,
        fuchsia: vermelhao, pink: vermelhao,
        cosmic: { dark: '#12140F', deep: '#171913', ouro: '#E8422E', electric: '#E8422E', soft: '#D9D2BF' },
        primary: '#E8422E', secondary: '#6F6D64', accent: '#E8422E',
        backgroundLight: '#EFE9D8', backgroundDark: '#12140F',
        textPrimary: '#F4EFE1', textSecondary: '#D9D2BF',
        electricBlue: '#6F6D64', cyanSoft: '#A9AD8F', magentaSoft: '#E87A61',
      },
      // Cantos retos: papel cortado, não cartão de app. Só o círculo sobrevive.
      borderRadius: {
        none: '0', sm: '0', DEFAULT: '0', md: '0', lg: '0',
        xl: '0', '2xl': '0', '3xl': '0', full: '9999px',
      },
      // Sem sombras/vidro/brilho: separação por fio 1px e vazio.
      boxShadow: {
        sm: 'none', DEFAULT: 'none', md: 'none', lg: 'none',
        xl: 'none', '2xl': 'none', inner: 'none', none: 'none',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui'],
        serif: ['Fraunces', 'Georgia', 'serif'],
      },
      animation: { 'fade-up': 'fadeUp 0.6s ease-out' },
      keyframes: {
        fadeUp: {
          '0%': { opacity: 0, transform: 'translateY(16px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
