/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        scrapbook: {
          pink: {
            50: '#fff5f7',
            100: '#ffe4e9',
            200: '#ffd0da',
            300: '#fbaab9',
            400: '#f87b96',
            500: '#ee4f75',
            600: '#da2d5a',
          },
          blush: '#fde8ed',
          rose: '#f68ba2',
          cream: '#fffdf9',
          vanilla: '#fcf8f2',
          lavender: '#f3e8ff',
          peach: '#ffe8db',
          softgray: '#786f74',
          dark: '#3d3238',
        }
      },
      fontFamily: {
        cute: ['"Quicksand"', '"Nunito"', 'system-ui', 'sans-serif'],
        handwriting: ['"Caveat"', '"Indie Flower"', 'cursive'],
        pixel: ['"Silkscreen"', '"Press Start 2P"', 'monospace'],
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(248, 123, 150, 0.12), 0 2px 6px -1px rgba(0, 0, 0, 0.04)',
        'romantic': '0 10px 30px -4px rgba(244, 114, 152, 0.2), 0 4px 10px -2px rgba(0, 0, 0, 0.05)',
        'polaroid': '0 8px 24px -3px rgba(61, 50, 56, 0.12), 0 2px 8px -1px rgba(61, 50, 56, 0.06)',
      },
      borderRadius: {
        'squircle': '1.75rem',
        'squircle-lg': '2.25rem',
      }
    },
  },
  plugins: [],
}
