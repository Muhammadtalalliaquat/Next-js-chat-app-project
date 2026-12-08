import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#4F46E5", dark: "#3730A3", soft: "#EEF0FF" },
        ink: { DEFAULT: "#1C1A33", rail: "#1E1B4B", night: "#0F0D2E" },
        surface: "#F4F3FA",
        line: "#E6E4F2",
        muted: "#5B587E",
        subtle: "#6B6890",
        lilac: "#C7C4F2",
        amber: { DEFAULT: "#F59E0B", soft: "#FEF3C7", text: "#B45309" },
        select: "#EEEDFB",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-inter)", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
