import { type ReactNode, createContext, useContext, useLayoutEffect, useSyncExternalStore } from "react";

export type Theme = "passport" | "vault";
const ThemeContext = createContext<Theme>("vault");
export const useTheme = () => useContext(ThemeContext);

function selected(): Theme {
  const query = new URLSearchParams(window.location.search).get("theme");
  return query === "passport" ? "passport" : "vault";
}

function watch(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(watch, selected);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function themedPath(path: string): string {
  const url = new URL(path, window.location.origin);
  const current = new URLSearchParams(window.location.search).get("theme");
  if (!url.searchParams.has("theme") && (current === "passport" || current === "vault")) {
    url.searchParams.set("theme", current);
  }
  return url.pathname + url.search + url.hash;
}

export function ThemeSwitch() {
  const current = useTheme();
  function switchTo(theme: Theme) {
    const url = new URL(window.location.href);
    url.searchParams.set("theme", theme);
    window.history.replaceState(null, "", url);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }
  return (
    <fieldset className="theme-switch">
      <legend className="sr-only">Interface theme</legend>
      {(["passport", "vault"] as const).map((theme) => (
        <button key={theme} type="button" aria-pressed={theme === current} onClick={() => switchTo(theme)}>
          {theme === "passport" ? "Passport" : "Vault"}
        </button>
      ))}
    </fieldset>
  );
}
