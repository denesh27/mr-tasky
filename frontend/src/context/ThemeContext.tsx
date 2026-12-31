import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { flushSync } from "react-dom";

export type ThemeMode = "light" | "dark";

export type ThemeToggleOrigin =
  | HTMLElement
  | { x: number; y: number }
  | null
  | undefined;

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  setTheme: (next: ThemeMode, origin?: ThemeToggleOrigin) => void;
  toggleTheme: (origin?: ThemeToggleOrigin) => void;
}

const STORAGE_KEY = "mrtasky_theme";

const applyThemeToDom = (mode: ThemeMode) => {
  const root = document.documentElement;
  root.classList.toggle("dark", mode === "dark");
  root.dataset.theme = mode;
  root.style.colorScheme = mode;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", mode === "dark" ? "#07111F" : "#0F2942");
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota / private mode issues
  }
};

const readInitialTheme = (): ThemeMode => {
  if (typeof document !== "undefined") {
    if (document.documentElement.classList.contains("dark")) return "dark";
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === "dark" || stored === "light") return stored;
    } catch {
      // Ignore
    }
    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      return "dark";
    }
  }
  return "light";
};

const resolveOriginPoint = (origin?: ThemeToggleOrigin) => {
  if (typeof window === "undefined") return { x: 0, y: 0 };
  if (origin && "getBoundingClientRect" in origin) {
    const rect = origin.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  }
  if (origin && "x" in origin && "y" in origin) {
    return origin;
  }
  return { x: window.innerWidth - 48, y: 36 };
};

const runFallbackRipple = (
  next: ThemeMode,
  x: number,
  y: number,
  endRadius: number,
  commit: () => void,
) => {
  const overlay = document.createElement("div");
  overlay.setAttribute("aria-hidden", "true");
  Object.assign(overlay.style, {
    position: "fixed",
    inset: "0",
    zIndex: "9999",
    pointerEvents: "none",
    background:
      next === "dark"
        ? "radial-gradient(circle at center, rgba(14, 29, 49, 0.92), rgba(7, 17, 31, 0.96))"
        : "radial-gradient(circle at center, rgba(255, 255, 255, 0.9), rgba(243, 247, 252, 0.96))",
    clipPath: `circle(0px at ${x}px ${y}px)`,
    opacity: "0.95",
  });
  document.body.appendChild(overlay);

  const anim = overlay.animate(
    [
      { clipPath: `circle(0px at ${x}px ${y}px)`, opacity: 0.95 },
      { clipPath: `circle(${endRadius}px at ${x}px ${y}px)`, opacity: 0.82 },
    ],
    {
      duration: 420,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      fill: "forwards",
    },
  );

  window.setTimeout(commit, 180);
  anim.onfinish = () => {
    const fade = overlay.animate([{ opacity: 0.82 }, { opacity: 0 }], {
      duration: 180,
      easing: "ease-out",
      fill: "forwards",
    });
    fade.onfinish = () => overlay.remove();
  };
};

const defaultContextValue: ThemeContextValue = {
  theme: "light",
  isDark: false,
  setTheme: (next) => applyThemeToDom(next),
  toggleTheme: () => {
    const next: ThemeMode = document.documentElement.classList.contains("dark")
      ? "light"
      : "dark";
    applyThemeToDom(next);
  },
};

const ThemeContext = createContext<ThemeContextValue>(defaultContextValue);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme);

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  const setTheme = useCallback(
    (next: ThemeMode, origin?: ThemeToggleOrigin) => {
      if (next === theme) return;

      const commit = () => {
        setThemeState(next);
        applyThemeToDom(next);
      };

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (typeof document === "undefined" || prefersReducedMotion) {
        commit();
        return;
      }

      const { x, y } = resolveOriginPoint(origin);
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      const docWithTransition = document as Document & {
        startViewTransition?: (cb: () => void) => { ready: Promise<void> };
      };

      if (typeof docWithTransition.startViewTransition === "function") {
        try {
          const transition = docWithTransition.startViewTransition(() => {
            flushSync(() => {
              commit();
            });
          });

          transition.ready
            .then(() => {
              document.documentElement.animate(
                {
                  clipPath: [
                    `circle(0px at ${x}px ${y}px)`,
                    `circle(${endRadius}px at ${x}px ${y}px)`,
                  ],
                },
                {
                  duration: 600,
                  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                  pseudoElement: "::view-transition-new(root)",
                },
              );
            })
            .catch(() => {
              // Ignore cancelled view transition when user clicks rapidly
            });
          return;
        } catch {
          commit();
          return;
        }
      }

      if (typeof document.body?.animate === "function") {
        runFallbackRipple(next, x, y, endRadius, commit);
      } else {
        commit();
      }
    },
    [theme],
  );

  const toggleTheme = useCallback(
    (origin?: ThemeToggleOrigin) => {
      setTheme(theme === "dark" ? "light" : "dark", origin);
    },
    [theme, setTheme],
  );

  const value = useMemo(
    () => ({
      theme,
      isDark: theme === "dark",
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
