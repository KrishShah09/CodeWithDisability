import React, { useState } from "react";
import { PaletteIcon } from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import "../styles/ThemeSelector.css";

const ThemeSelector = () => {
  const { theme, currentTheme, setCurrentTheme, themes } = useTheme();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const toggleDropdown = () => {
    setIsDropdownOpen(!isDropdownOpen);
  };

  const handleThemeChange = (themeKey) => {
    setCurrentTheme(themeKey);
    localStorage.setItem("theme", themeKey);
    console.log(`Theme changed to ${themeKey}`);
    setIsDropdownOpen(false);
  };

  return (
    <div className="theme-selector">
      <button
        className="theme-selector-button"
        onClick={toggleDropdown}
        style={{
          backgroundColor: theme?.buttons?.primary?.bg || "#ffffff",
          color: theme?.buttons?.primary?.text || "#000000",
        }}
        onMouseOver={(e) =>
          (e.currentTarget.style.backgroundColor =
            theme?.buttons?.primary?.hoverBg || "#e0e0e0")
        }
        onMouseOut={(e) =>
          (e.currentTarget.style.backgroundColor =
            theme?.buttons?.primary?.bg || "#ffffff")
        }
      >
        <PaletteIcon className="icon" size={18} />
      </button>

      {isDropdownOpen && (
        <div
          className="theme-dropdown"
          style={{
            backgroundColor: theme?.modal?.background || "#ffffff",
            border: `1px solid ${theme?.border || "#cccccc"}`,
          }}
        >
          {Object.entries(themes || {}).map(([key, themeItem]) => (
            <button
              key={key}
              className={`theme-option ${currentTheme === key ? "active" : ""}`}
              onClick={() => handleThemeChange(key)}
              style={{
                backgroundColor:
                  currentTheme === key
                    ? theme?.buttons?.primary?.hoverBg || "#e0e0e0"
                    : theme?.modal?.background || "#ffffff",
                color: theme?.buttons?.primary?.text || "#000000",
              }}
              onMouseOver={(e) => {
                if (currentTheme !== key) {
                  e.currentTarget.style.backgroundColor =
                    theme?.buttons?.primary?.hoverBg || "#e0e0e0";
                }
              }}
              onMouseOut={(e) => {
                if (currentTheme !== key) {
                  e.currentTarget.style.backgroundColor =
                    theme?.modal?.background || "#ffffff";
                }
              }}
            >
              <div className="theme-option-label">
                <div
                  className="theme-color-preview"
                  style={{
                    background: `linear-gradient(to right, ${
                      themeItem?.background?.from || "#ffffff"
                    }, ${themeItem?.background?.to || "#f0f0f0"})`,
                    border: `1px solid ${theme?.border || "#cccccc"}`,
                  }}
                ></div>
                {themeItem?.name || "Unnamed Theme"}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ThemeSelector;
