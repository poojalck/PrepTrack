/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FAF7F0',
        beige: '#F0E9DC',
        cream: '#FFFDF8',
        sand: '#EAE3D5',
        charcoal: {
          DEFAULT: '#393832',
          soft: '#6B6A62',
          light: '#8A897F',
        },
        sage: {
          DEFAULT: '#A8B9A0',
          deep: '#6F8467',
          light: '#DCE4D7',
        },
        terracotta: {
          DEFAULT: '#D99A7C',
          deep: '#A85F3C',
          light: '#F3D6C5',
        },
        peach: {
          DEFAULT: '#F3D6C5',
          deep: '#DFA580',
        },
        lavender: {
          DEFAULT: '#DCD5EB',
          deep: '#9488B8',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(57, 56, 50, 0.04), 0 4px 16px rgba(57, 56, 50, 0.06)',
        pop: '0 8px 30px rgba(57, 56, 50, 0.12)',
      },
    },
  },
  plugins: [],
};
