import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  THEME_STORAGE_KEY,
  ThemeProvider,
  useTheme,
} from "./ThemeProvider";

type ChangeListener = (event: MediaQueryListEvent) => void;

function mockMatchMedia(initialDark: boolean) {
  let isDark = initialDark;
  const listeners = new Set<ChangeListener>();

  const mql = {
    get matches() {
      return isDark;
    },
    media: "(prefers-color-scheme: dark)",
    onchange: null,
    addEventListener: (_event: string, listener: ChangeListener) => {
      listeners.add(listener);
    },
    removeEventListener: (_event: string, listener: ChangeListener) => {
      listeners.delete(listener);
    },
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => true,
  };

  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockReturnValue(mql),
  });

  return {
    setDark(next: boolean) {
      isDark = next;
      const event = { matches: next } as MediaQueryListEvent;
      listeners.forEach((listener) => listener(event));
    },
  };
}

describe("ThemeProvider", () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("defaults to OS light preference when no preference is stored", () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });

    expect(result.current.mode).toBe("system");
    expect(result.current.resolvedTheme).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("defaults to OS dark preference when no preference is stored", () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });

    expect(result.current.mode).toBe("system");
    expect(result.current.resolvedTheme).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("persists manual toggle choice to localStorage", () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });

    act(() => {
      result.current.toggleTheme();
    });

    expect(result.current.mode).toBe("dark");
    expect(result.current.resolvedTheme).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");

    act(() => {
      result.current.toggleTheme();
    });

    expect(result.current.mode).toBe("light");
    expect(result.current.resolvedTheme).toBe("light");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  it("falls back to system mode when stored value is corrupted", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "invalid-value");
    mockMatchMedia(true);

    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });

    expect(result.current.mode).toBe("system");
    expect(result.current.resolvedTheme).toBe("dark");
  });

  it("updates resolved theme on OS change only while in system mode", () => {
    const media = mockMatchMedia(false);
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });

    act(() => {
      media.setDark(true);
    });
    expect(result.current.resolvedTheme).toBe("dark");

    act(() => {
      result.current.setMode("light");
    });
    act(() => {
      media.setDark(true);
    });
    expect(result.current.resolvedTheme).toBe("light");
  });
});
