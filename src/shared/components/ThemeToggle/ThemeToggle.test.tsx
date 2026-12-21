import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { THEME_STORAGE_KEY, ThemeProvider } from "@app/providers";
import { ThemeToggle } from "./index";

describe("ThemeToggle", () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockReturnValue({
        matches: false,
        media: "(prefers-color-scheme: dark)",
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    });
  });

  it("renders accessible label and toggles between light and dark mode", () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );

    const button = screen.getByTestId("theme-toggle");
    expect(button).toHaveAttribute("aria-label", "Chuyển sang chế độ tối");
    expect(document.documentElement.dataset.theme).toBe("light");

    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-label", "Chuyển sang chế độ sáng");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");

    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-label", "Chuyển sang chế độ tối");
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});
