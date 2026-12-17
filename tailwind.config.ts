import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        background: "#090D18",
        card: "#121A2B",
        border: "rgba(148, 163, 184, 0.12)",
        primary: {
          DEFAULT: "#6366F1",
          foreground: "#F8FAFC",
        },
        secondary: {
          DEFAULT: "#06B6D4",
          foreground: "#F8FAFC",
        },
        success: "#10B981",
        warning: "#F59E0B",
        danger: "#EF4444",
        foreground: "#F8FAFC",
        muted: {
          DEFAULT: "#1A2338",
          foreground: "#94A3B8",
        },
        accent: {
          DEFAULT: "#1A2338",
          foreground: "#F8FAFC",
        },
        destructive: {
          DEFAULT: "#EF4444",
          foreground: "#F8FAFC",
        },
        popover: {
          DEFAULT: "#121A2B",
          foreground: "#F8FAFC",
        },
        input: "rgba(148, 163, 184, 0.16)",
        ring: "#6366F1",
      },
      borderRadius: {
        lg: "1rem",
        md: "0.75rem",
        sm: "0.5rem",
      },
      boxShadow: {
        glow: "0 0 24px rgba(99, 102, 241, 0.25)",
        card: "0 8px 30px rgba(0,0,0,0.35)",
      },
      backgroundImage: {
        "gradient-primary": "linear-gradient(135deg, #6366F1 0%, #06B6D4 100%)",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};
export default config;
