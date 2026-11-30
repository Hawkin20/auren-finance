import React from 'react';
import { cn } from '../../lib/utils';

export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <div className={cn("bg-auren-surface rounded-xl border border-auren-border p-5 shadow-[0_1px_3px_rgba(0,0,0,0.02)]", className)}>
    {children}
  </div>
);

interface StatCardProps {
  label: string;
  value: string;
  subValue?: string;
  icon?: React.ReactNode;
  trend?: { value: string; positive: boolean };
}

export const StatCard: React.FC<StatCardProps> = ({ label, value, subValue, icon, trend }) => {
  return (
    <Card className="flex flex-col justify-between">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium uppercase tracking-wider text-auren-muted">{label}</span>
        {icon && <div className="text-auren-green-600 p-2 bg-auren-green-50 rounded-lg">{icon}</div>}
      </div>
      <div>
        <div className="text-2xl font-semibold tracking-tight text-auren-charcoal">{value}</div>
        {(subValue || trend) && (
          <div className="flex items-center gap-2 mt-1.5 text-xs">
            {trend && (
              <span className={cn("font-medium", trend.positive ? "text-auren-green-600" : "text-rose-600")}>
                {trend.positive ? "↑" : "↓"} {trend.value}
              </span>
            )}
            {subValue && <span className="text-auren-muted">{subValue}</span>}
          </div>
        )}
      </div>
    </Card>
  );
};
