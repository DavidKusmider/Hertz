import type { Config } from "tailwindcss";

// Only names: the values live in src/app/theme.css.
const names = [
  "page", "surface", "raised", "line", "ink", "muted", "sky", "sky-bubble",
  "signal", "signal-strong", "on-signal", "needle", "veil",
];

const config: Config = {
  content: ["./src/app/**/*.{ts,tsx}"],
  theme: {
    colors: {
      transparent: "transparent",
      current: "currentColor",
      ...Object.fromEntries(names.map((name) => [name, `var(--${name})`])),
    },
    extend: {
      borderRadius: { control: "var(--radius-control)", panel: "var(--radius-panel)", bubble: "var(--radius-bubble)" },
      boxShadow: { float: "var(--shadow-float)" },
      minHeight: { 11: "2.75rem" },
    },
  },
  plugins: [],
};
export default config;
