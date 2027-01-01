import type { Config } from "tailwindcss";

// Token mengikuti Cantum OnePay: navy, netral kebiruan, huruf mono, tombol pill.
const navy = {
  50: "#e8edf8",
  100: "#dbe3f4",
  200: "#c3cfea",
  300: "#95a8d3",
  400: "#4a649f",
  500: "#14306e",
  600: "#0a1f4d",
  700: "#14306e",
  800: "#0a1f4d",
  900: "#081a40",
  950: "#050f28",
};
const ink = {
  50: "#f6f8fc",
  100: "#eef1f8",
  200: "#dfe3ee",
  300: "#c2c9da",
  400: "#646e87",
  500: "#566079",
  600: "#47516b",
  700: "#313b55",
  800: "#1b2540",
  900: "#0a1226",
  950: "#060b18",
};
const mono = [
  "var(--font-mono)",
  "ui-monospace",
  "SF Mono",
  "Menlo",
  "monospace",
];

const config: Config = {
  content: [
    "./src/components/**/*.{js,ts,jsx,tsx}",
    "./src/app/**/*.{js,ts,jsx,tsx}",
    "./src/features/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: { brand: navy, emerald: navy, slate: ink },
      fontFamily: { sans: mono, mono },
      fontWeight: {
        semibold: "500",
        bold: "500",
        extrabold: "500",
        black: "700",
      },
      borderRadius: { xl: "14px", "2xl": "22px" },
    },
  },
  plugins: [],
};

export default config;
