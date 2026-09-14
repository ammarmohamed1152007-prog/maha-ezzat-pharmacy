/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        teal: {
          950: "#0A3E3D",
          900: "#0E6E6B",
          800: "#128784",
          700: "#16A3A0",
          600: "#1BB8B4",
          100: "#E3F5F4",
          50: "#F2FAF9",
        },
        maroon: {
          900: "#5E1420",
          800: "#7A1A29",
          700: "#8E1B2E",
          600: "#A82438",
          100: "#F7E4E7",
        },
        ink: {
          900: "#12292A",
          700: "#2C4143",
          500: "#5B7273",
          300: "#9CAFAF",
          100: "#E7EEED",
        },
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(18,41,42,0.06), 0 8px 24px -12px rgba(14,110,107,0.18)",
      },
      borderRadius: {
        card: "14px",
      },
    },
  },
  plugins: [],
};
