/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Tokens do Universo (valores em src/index.css, ver DESIGN.md).
        // Tripletos RGB permitem opacidade: bg-universo-fundo/55.
        universo: {
          profundo: 'rgb(var(--uh-profundo-rgb) / <alpha-value>)',
          fundo: 'rgb(var(--uh-fundo-rgb) / <alpha-value>)',
          veu: 'rgb(var(--uh-veu-rgb) / <alpha-value>)',
          'superficie-baixa': 'rgb(var(--uh-superficie-baixa-rgb) / <alpha-value>)',
          painel: 'rgb(var(--uh-painel-rgb) / <alpha-value>)',
          superficie: 'rgb(var(--uh-superficie-rgb) / <alpha-value>)',
          'superficie-alta': 'rgb(var(--uh-superficie-alta-rgb) / <alpha-value>)',
          sobreposicao: 'rgb(var(--uh-sobreposicao-rgb) / <alpha-value>)',
        },
        cosmic: {
          dark: '#0A1622',
          deep: '#122636',
          ouro: '#B9822E',
          electric: '#C9973F',
          soft: '#E0B45C',
        },
        primary: '#B9822E', // ouro antigo
        secondary: '#35B5A5', // teal
        accent: '#E0B45C', // ouro claro
        backgroundLight: '#FFF5F7', // light warm background
        backgroundDark: '#0A1622', // tinta profunda
        textPrimary: '#FBF6EA', // pergaminho claro
        textSecondary: '#D8CDB6', // pergaminho suave
        electricBlue: '#35B5A5',
        cyanSoft: '#7FD1C0',
        magentaSoft: '#E8D9B8',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui'],
        serif: ['Fraunces', 'Georgia', 'serif'],
      },
      animation: {
        'bg-pulse': 'pulse 6s ease-in-out infinite',
        'border-glow': 'borderGlow 3s ease-in-out infinite',
        'fade-up': 'fadeUp 0.6s ease-out',
        'float': 'float 6s ease-in-out infinite',
        'twinkle': 'twinkle 4s ease-in-out infinite',
      },
      keyframes: {
        pulse: {
          '0%, 100%': { opacity: 1 },
          '50%': { opacity: 0.7 },
        },
        borderGlow: {
          '0%, 100%': { boxShadow: '0 0 8px #35B5A5' },
          '50%': { boxShadow: '0 0 20px #E0B45C' },
        },
        fadeUp: {
          '0%': { opacity: 0, transform: 'translateY(30px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        twinkle: {
          '0%, 100%': { opacity: 1 },
          '50%': { opacity: 0.3 },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}
