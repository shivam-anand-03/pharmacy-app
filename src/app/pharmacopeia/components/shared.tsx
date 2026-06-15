import * as React from "react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/** Render a value, falling back to an em-dash for empty / unspecified data. */
export function display(value: unknown, suffix = ""): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value === 0) return "—";
    return `${value}${suffix}`;
  }
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string") {
    const str = value.trim();
    return str.length === 0 ? "—" : `${str}${suffix}`;
  }
  return "—";
}

/** A titled card section with an optional icon and trailing actions. */
export function Section({
  title,
  icon: Icon,
  action,
  children,
  className,
}: {
  title: string;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-sm">
          {Icon && <Icon size={16} className="text-primary" />}
          {title}
        </CardTitle>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

/** A label / value pair laid out as a row. */
export function DataRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/60 py-2 last:border-b-0">
      <span className="text-muted-foreground shrink-0 text-xs">{label}</span>
      <span
        className={cn(
          "text-right text-sm font-medium break-words",
          mono && "font-mono text-xs",
        )}
      >
        {value}
      </span>
    </div>
  );
}

/** A compact metric tile for numeric molecular descriptors. */
export function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border bg-muted/30 p-3">
      <p className="text-muted-foreground text-[11px] tracking-wide uppercase">
        {label}
      </p>
      <p className="mt-1 font-mono text-lg font-semibold">{value}</p>
      {hint && <p className="text-muted-foreground mt-0.5 text-[11px]">{hint}</p>}
    </div>
  );
}

/** Preserve whitespace / newlines for verbatim monograph text. */
export function VerbatimText({ text }: { text: string }) {
  if (!text || text.trim().length === 0) {
    return <p className="text-muted-foreground text-sm italic">Not provided.</p>;
  }
  return (
    <pre className="text-foreground/90 font-sans text-sm leading-relaxed whitespace-pre-wrap">
      {text}
    </pre>
  );
}
