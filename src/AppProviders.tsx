import { useEffect, useState, type ReactNode } from "react";
import { App as AntApp, ConfigProvider, theme } from "antd";
import { ThemeModeContext, type ThemeMode } from "./hooks/useThemeMode";
import { AuthContext } from "./hooks/useAuth";
import { api } from "./lib/api";
import { clearToken, getToken, setAuthErrorHandler, setToken } from "./lib/auth";

const STORAGE_KEY = "theme-mode";

function getInitialMode(): ThemeMode {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(getInitialMode);
  const isDark = mode === "dark";

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, mode);
    document.documentElement.style.colorScheme = mode;
  }, [mode]);

  const toggle = () => setMode((m) => (m === "dark" ? "light" : "dark"));

  const [isAuthenticated, setIsAuthenticated] = useState(() => getToken() !== null);

  useEffect(() => {
    setAuthErrorHandler(() => setIsAuthenticated(false));
  }, []);

  const login = async (username: string, password: string) => {
    const { token } = await api.login(username, password);
    setToken(token);
    setIsAuthenticated(true);
  };

  const logout = () => {
    api.logout().catch(() => undefined);
    clearToken();
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, login, logout }}>
      <ThemeModeContext.Provider value={{ isDark, toggle }}>
        <ConfigProvider
          theme={{
            algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
            token: {
              fontFamily: '"Noto Sans Lao", system-ui, "Segoe UI", Roboto, sans-serif',
              colorPrimary: "#c2410c",
              borderRadius: 8,
            },
          }}
        >
          <AntApp>{children}</AntApp>
        </ConfigProvider>
      </ThemeModeContext.Provider>
    </AuthContext.Provider>
  );
}
