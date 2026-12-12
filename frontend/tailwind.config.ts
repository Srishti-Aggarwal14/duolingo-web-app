import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Nunito", "ui-rounded", "SF Pro Rounded", "Segoe UI", "system-ui", "sans-serif"],
      },
      colors: {
        duo: {
          green: "#58CC02",
          greenDark: "#46A302",
          greenLight: "#D7FFB8",
          blue: "#1CB0F6",
          blueDark: "#1899D6",
          blueLight: "#DDF4FF",
          red: "#FF4B4B",
          redDark: "#EA2B2B",
          redLight: "#FFDFE0",
          gold: "#FFC800",
          goldDark: "#E5A400",
          orange: "#FF9600",
          purple: "#CE82FF",
          purpleDark: "#A560E8",
          teal: "#00CD9C",
          eel: "#4B4B4B",
          wolf: "#777777",
          hare: "#AFAFAF",
          swan: "#E5E5E5",
          polar: "#F7F7F7",
          darkBg: "#131F24",
          darkCard: "#1B2B33",
          darkBorder: "#37464F",
        },
      },
      keyframes: {
        floatBounce: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        shake: {
          "0%, 100%": { transform: "translateX(0)" },
          "20%": { transform: "translateX(-6px)" },
          "40%": { transform: "translateX(6px)" },
          "60%": { transform: "translateX(-4px)" },
          "80%": { transform: "translateX(4px)" },
        },
        popIn: {
          "0%": { transform: "scale(0.88)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
      },
      animation: {
        floatBounce: "floatBounce 1.8s ease-in-out infinite",
        shake: "shake 0.35s ease-in-out",
        popIn: "popIn 0.22s cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
