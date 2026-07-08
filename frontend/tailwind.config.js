/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Lab-instrument palette: deep ink surfaces, precise neutrals.
        ink: {
          900: "#090b10", // page background — near-black with cool undertone
          800: "#10141b", // panel background
          700: "#161c25", // raised panel
          600: "#20272f", // borders / hairlines (whisper-thin, low contrast)
          500: "#2c3540", // muted lines
        },
        mist: {
          100: "#e9eef3", // primary text
          300: "#a7b5c4", // secondary text
          500: "#66758a", // captions
        },
        // Biological accents encode expression direction:
        down: "#3ee0d6", // cyan — suppressed / lower in miR-24
        up: "#f5ab4c", // amber — elevated / higher in miR-24
        signal: "#7fc7ff", // interactive/link accent
        glow: {
          down: "rgba(62,224,214,0.35)",
          up: "rgba(245,171,76,0.35)",
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', "system-ui", "sans-serif"],
        body: ['"Inter"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        "glow-down": "0 0 0 1px rgba(62,224,214,0.4), 0 0 18px rgba(62,224,214,0.25)",
        "glow-up": "0 0 0 1px rgba(245,171,76,0.4), 0 0 18px rgba(245,171,76,0.25)",
        panel: "0 1px 0 rgba(255,255,255,0.03) inset, 0 8px 30px rgba(0,0,0,0.35)",
      },
      letterSpacing: {
        tightest: "-0.03em",
      },
    },
  },
  plugins: [],
};
