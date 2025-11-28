import React, { createContext, useContext, useState } from "react";

const themes = {
  light: {
    name: "Light",
    background: {
      from: "#FFFFFF",
      to: "#F8FAFC",
    },
    nav: "#FFFFFF",
    sidebar: "#FFFFFF",
    border: "#E2E8F0",
    editor: {
      bg: "#FFFFFF",
      text: "#1E293B",
      lineNumbers: {
        bg: "#F8FAFC",
        text: "#94A3B8",
      },
      header: {
        from: "#1E293B",
        to: "#334155",
      },
      gutter: "#F8FAFC",
    },
    output: {
      bg: "#FFFFFF",
      text: "#1E293B",
      header: {
        from: "#1E293B",
        to: "#334155",
      },
    },
    buttons: {
      primary: {
        bg: "#F1F5F9",
        hoverBg: "#E2E8F0",
        text: "#1E293B",
      },
      secondary: {
        bg: "#F1F5F9",
        hoverBg: "#E2E8F0",
        text: "#1E293B",
      },
      accent: {
        bg: "#F1F5F9",
        hoverBg: "#E2E8F0",
        text: "#1E293B",
      },
      run: {
        bg: "#2563EB",
        hoverBg: "#1D4ED8",
        text: "#FFFFFF",
      },
    },
    modal: {
      overlay: "rgba(0, 0, 0, 0.4)",
      background: "#FFFFFF",
      text: "#1E293B",
      border: "#E2E8F0",
      closeButton: "#64748B",
      fileCard: {
        background: "#F8FAFC",
        border: "#E2E8F0",
        text: "#475569",
      },
    },
  },
  dark: {
    name: "Dark",
    background: {
      from: "#0F172A",
      to: "#1E293B",
    },
    nav: "#1E293B",
    sidebar: "#1E293B",
    border: "#334155",
    editor: {
      bg: "#0F172A",
      text: "#F8FAFC",
      lineNumbers: {
        bg: "#1E293B",
        text: "#64748B",
      },
      header: {
        from: "#334155",
        to: "#475569",
      },
      gutter: "#1E293B",
    },
    output: {
      bg: "#0F172A",
      text: "#F8FAFC",
      header: {
        from: "#334155",
        to: "#475569",
      },
    },
    buttons: {
      primary: {
        bg: "#334155",
        hoverBg: "#475569",
        text: "#F8FAFC",
      },
      secondary: {
        bg: "#334155",
        hoverBg: "#475569",
        text: "#F8FAFC",
      },
      accent: {
        bg: "#334155",
        hoverBg: "#475569",
        text: "#F8FAFC",
      },
      run: {
        bg: "#2563EB",
        hoverBg: "#1D4ED8",
        text: "#FFFFFF",
      },
    },
    modal: {
      overlay: "rgba(0, 0, 0, 0.6)",
      background: "#1E293B",
      text: "#F8FAFC",
      border: "#334155",
      closeButton: "#94A3B8",
      fileCard: {
        background: "#0F172A",
        border: "#334155",
        text: "#E2E8F0",
      },
    },
  },
};

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [currentTheme, setCurrentTheme] = useState("light");

  const theme = themes[currentTheme];

  return (
    <ThemeContext.Provider
      value={{ theme, currentTheme, setCurrentTheme, themes }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
