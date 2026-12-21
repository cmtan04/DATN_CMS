import { MoonOutlined, SunOutlined } from "@ant-design/icons";
import { Button, Tooltip } from "antd";
import type { TooltipPlacement } from "antd/es/tooltip";
import { useTheme } from "@app/providers";
import "./styles.scss";

export interface ThemeToggleProps {
  className?: string;
  tooltipPlacement?: TooltipPlacement;
  size?: "small" | "middle" | "large";
}

export function ThemeToggle({
  className,
  tooltipPlacement = "top",
  size = "middle",
}: ThemeToggleProps) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const label = isDark ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối";
  const classes = ["theme-toggle-btn", className].filter(Boolean).join(" ");

  return (
    <Tooltip title={label} placement={tooltipPlacement}>
      <Button
        type="default"
        shape="circle"
        size={size}
        className={classes}
        icon={isDark ? <SunOutlined /> : <MoonOutlined />}
        onClick={toggleTheme}
        aria-label={label}
        data-testid="theme-toggle"
      />
    </Tooltip>
  );
}
