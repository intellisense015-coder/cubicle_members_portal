import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: "rgb(var(--forest) / <alpha-value>)", "dark-forest": "rgb(var(--forest-deep) / <alpha-value>)", ink: "rgb(var(--ink-rgb) / <alpha-value>)", muted: "rgb(var(--muted-rgb) / <alpha-value>)", line: "rgb(var(--line-rgb) / <alpha-value>)", cream: "rgb(var(--canvas) / <alpha-value>)", "warm-white": "rgb(var(--surface-rgb) / <alpha-value>)", sage: "rgb(var(--forest-soft) / <alpha-value>)", "sage-pale": "rgb(var(--surface-muted-rgb) / <alpha-value>)", amber: "rgb(var(--amber) / <alpha-value>)", red: "rgb(var(--red) / <alpha-value>)", lavender: "rgb(var(--lavender) / <alpha-value>)", "lavender-ink": "rgb(var(--lavender-ink) / <alpha-value>)"
      },
      fontFamily: { display: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"], sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"] },
      boxShadow: { soft: "0 12px 40px rgba(15,23,42,.07)", float: "0 22px 60px rgba(15,23,42,.12)" }
    }
  },
  plugins: []
};
export default config;
