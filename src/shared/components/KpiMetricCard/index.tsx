import type { ReactNode } from "react";
import "./styles.scss";

export type KpiTone = "blue" | "green" | "orange" | "red";

export interface KpiMetricCardProps {
  label: string;
  value: string | number;
  trend?: string;
  tone?: KpiTone;
  icon?: ReactNode;
}

export function KpiMetricCard({
  label,
  value,
  trend,
  tone = "blue",
  icon,
}: KpiMetricCardProps) {
  return (
    <div className={`kpi-metric-card kpi-metric-card--${tone}`}>
      <div className="kpi-metric-card__head">
        <span className="kpi-metric-card__label">{label}</span>
        {icon ? (
          <span className="kpi-metric-card__icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
      </div>

      <div className="kpi-metric-card__value tabular-nums">{value}</div>

      {trend ? (
        <div className="kpi-metric-card__footer">
          <span className="kpi-metric-card__trend-pill">
            <span className="kpi-metric-card__trend-dot" aria-hidden="true" />
            {trend}
          </span>
        </div>
      ) : null}
    </div>
  );
}
