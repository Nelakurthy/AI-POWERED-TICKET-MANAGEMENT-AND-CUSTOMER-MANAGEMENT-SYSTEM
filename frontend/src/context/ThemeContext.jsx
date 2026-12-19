import { createContext, useContext, useEffect, useMemo } from "react";

// The product uses one consistent light navy-and-blue theme; no mode switch is exposed.
const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", "light");
    document.documentElement.style.colorScheme = "light";
  }, []);

  const value = useMemo(() => ({ theme: "light", setTheme: () => {}, toggleTheme: () => {} }), []);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}
