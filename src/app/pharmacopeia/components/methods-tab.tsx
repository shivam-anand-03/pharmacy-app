import { Gauge, Thermometer, Clock, Waves, FlaskConical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Section, DataRow, display } from "./shared";
import type { HplcMethod } from "../types";

const columnSpec = (m: HplcMethod): string => {
  const parts: string[] = [];
  if (m.length) parts.push(`${m.length} mm`);
  if (m.innerDiameter) parts.push(`${m.innerDiameter} mm ID`);
  if (m.particleSize) parts.push(`${m.particleSize} µm`);
  return parts.length ? parts.join(" × ") : "—";
};

const KeyParam = ({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  value: string;
}) => (
  <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-3">
    <Icon size={18} className="text-primary shrink-0" />
    <div className="min-w-0">
      <p className="text-muted-foreground text-[11px] uppercase">{label}</p>
      <p className="truncate text-sm font-semibold">{value}</p>
    </div>
  </div>
);

const MethodDetails = ({ method }: { method: HplcMethod }) => {
  const isGradient = method.elutionMode === "gradient";
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KeyParam
          icon={Waves}
          label="Flow rate"
          value={method.flowRate ? `${method.flowRate} mL/min` : "—"}
        />
        <KeyParam
          icon={Thermometer}
          label="Temperature"
          value={method.temperature ? `${method.temperature} °C` : "—"}
        />
        <KeyParam
          icon={Gauge}
          label="Detection"
          value={method.detectionWavelength ? `${method.detectionWavelength} nm` : "—"}
        />
        <KeyParam
          icon={Clock}
          label="Run time"
          value={method.runTime ? `${method.runTime} min` : "—"}
        />
      </div>

      <div className="grid gap-x-8 gap-y-0 md:grid-cols-2">
        <DataRow label="Column" value={display(method.columnName)} />
        <DataRow label="Stationary phase" value={display(method.phase)} />
        <DataRow label="Dimensions" value={columnSpec(method)} mono />
        <DataRow
          label="Elution mode"
          value={
            <Badge variant={isGradient ? "default" : "secondary"} className="text-xs">
              {display(method.elutionMode)}
            </Badge>
          }
        />
        <DataRow label="Mobile phase A" value={display(method.mobilePhaseA)} />
        <DataRow label="Mobile phase B" value={display(method.mobilePhaseB)} />
        {isGradient ? (
          <>
            <DataRow
              label="Gradient"
              value={
                method.gradientStart != null && method.gradientEnd != null
                  ? `${method.gradientStart}% → ${method.gradientEnd}% B`
                  : "—"
              }
            />
            <DataRow
              label="Gradient time"
              value={method.gradientTime ? `${method.gradientTime} min` : "—"}
            />
          </>
        ) : (
          <DataRow
            label="Organic %"
            value={method.organicPercent ? `${method.organicPercent}%` : "—"}
          />
        )}
        <DataRow label="Diluent" value={display(method.diluent)} />
      </div>

      <div className="space-y-3 border-t pt-3">
        <div>
          <p className="text-muted-foreground mb-1 text-xs">Sample preparation</p>
          <p className="text-sm whitespace-pre-wrap">{display(method.samplePrep)}</p>
        </div>
        <div>
          <p className="text-muted-foreground mb-1 text-xs">Standard preparation</p>
          <p className="text-sm whitespace-pre-wrap">{display(method.standardPrep)}</p>
        </div>
      </div>
    </div>
  );
};

const MethodsTab = ({
  assayMethod,
  impurityMethod,
}: {
  assayMethod: HplcMethod;
  impurityMethod: HplcMethod;
}) => {
  return (
    <div className="space-y-6">
      <Section title="Assay Method" icon={FlaskConical}>
        <MethodDetails method={assayMethod} />
      </Section>
      <Section title="Organic Impurities Method" icon={FlaskConical}>
        <MethodDetails method={impurityMethod} />
      </Section>
    </div>
  );
};

export default MethodsTab;
