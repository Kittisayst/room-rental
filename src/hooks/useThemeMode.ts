import { createContext, useContext } from "react";

export type ThemeMode = "light" | "dark";

export const ThemeModeContext = createContext<{ isDark: boolean; toggle: () => void } | null>(null);

export function useThemeMode() {
  const ctx = useContext(ThemeModeContext);
  if (!ctx) throw new Error("useThemeMode must be used within AppProviders");
  return ctx;
}
