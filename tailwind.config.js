/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"] },
      colors: {
        brand: {
          50: "#effcf7", 100: "#d8f7e9", 200: "#b4efd5", 300: "#7fe2bb",
          400: "#43cd98", 500: "#1fb17a", 600: "#138f63", 700: "#117250",
          800: "#115a41", 900: "#104a37"
        }
      },
      boxShadow: { soft: "0 8px 30px rgba(15, 23, 42, 0.06)" }
    }
  },
  plugins: []
};