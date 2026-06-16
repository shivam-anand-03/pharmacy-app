import { Building2, Ruler, ArrowUpRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatValue } from "../types";
import type { ColumnRow } from "../types";

const Spec = ({ label, value }: { label: string; value: string }) => (
  <div>
    <p className="text-muted-foreground text-[11px] uppercase">{label}</p>
    <p className="font-mono text-sm font-medium">{value}</p>
  </div>
);

const ColumnCard = ({
  column,
  onSelect,
}: {
  column: ColumnRow;
  onSelect: (column: ColumnRow) => void;
}) => {
  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={() => onSelect(column)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(column);
        }
      }}
      className="group cursor-pointer transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <CardHeader className="gap-1">
        <CardTitle className="flex items-start justify-between gap-2 text-sm">
          <span className="line-clamp-2">{column.name}</span>
          <ArrowUpRight
            size={16}
            className="text-muted-foreground shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
          />
        </CardTitle>
        <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
          <Building2 size={13} />
          {column.manufacturer}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{column.phase}</Badge>
          {column.usp && <Badge variant="outline">USP {column.usp}</Badge>}
          {column.endcapped && <Badge variant="outline">Endcapped</Badge>}
        </div>
        <div className="text-muted-foreground flex items-center gap-1.5 text-[11px] uppercase">
          <Ruler size={12} /> Dimensions
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Spec label="Particle" value={formatValue(column.particleSize, "µm")} />
          <Spec label="Length" value={formatValue(column.length, "mm")} />
          <Spec label="ID" value={formatValue(column.innerDiameter, "mm")} />
        </div>
      </CardContent>
    </Card>
  );
};

export default ColumnCard;
