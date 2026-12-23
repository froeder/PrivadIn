import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { AppTheme } from "../types";
import { LUZ_ACESA, LUZ_APAGADA, type Cores } from "../theme/cores";

export const THEME_STORAGE_KEY = "@privadin:appearance_theme";

export interface ThemeContextValue {
  theme: AppTheme;
  resolvedTheme: "dark" | "light";
  colors: Cores;
  setTheme: (nextTheme: AppTheme) => void;
  toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * O que sai do app em imagem é sempre igual, com a luz acesa: quem recebe não
 * escolheu o tema de quem enviou.
 */
export function ComLuzAcesa({ children }: { children: React.ReactNode }) {
  const tema = useContext(ThemeContext);
  const aceso = useMemo<ThemeContextValue | null>(
    () => tema && { ...tema, resolvedTheme: "light", colors: LUZ_ACESA },
    [tema]
  );
  return <ThemeContext.Provider value={aceso}>{children}</ThemeContext.Provider>;
}

function normalizeTheme(val?: string | null): AppTheme {
  if (val === "light" || val === "dark" || val === "system") return val;
  return "light"; // Quem nunca escolheu começa com a luz acesa
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [theme, setThemeState] = useState<AppTheme>("light");
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((stored) => {
        if (isMounted && stored) setThemeState(normalizeTheme(stored));
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setIsLoaded(true);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const resolvedTheme: "dark" | "light" = useMemo(() => {
    if (theme === "system") {
      return systemColorScheme === "light" ? "light" : "dark";
    }
    return theme === "light" ? "light" : "dark";
  }, [theme, systemColorScheme]);

  const colors = useMemo(() => {
    return resolvedTheme === "light" ? LUZ_ACESA : LUZ_APAGADA;
  }, [resolvedTheme]);

  const setTheme = useCallback((nextTheme: AppTheme) => {
    setThemeState(nextTheme);
    void AsyncStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    const next: AppTheme = resolvedTheme === "dark" ? "light" : "dark";
    setTheme(next);
  }, [resolvedTheme, setTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      resolvedTheme,
      colors,
      setTheme,
      toggleTheme,
    }),
    [theme, resolvedTheme, colors, setTheme, toggleTheme]
  );

  // Evita abrir no tema errado e trocar logo em seguida
  if (!isLoaded) return null;

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
