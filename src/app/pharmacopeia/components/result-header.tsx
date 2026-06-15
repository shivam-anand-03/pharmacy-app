import { Pill, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ProductData } from "../types";

const ResultHeader = ({ data }: { data: ProductData }) => {
  const meta = [
    { label: "API", value: data.apiName },
    { label: "Salt form", value: data.saltForm },
    { label: "Dosage form", value: data.dosageForm },
    { label: "CAS", value: data.casNumber },
  ].filter((m) => m.value && m.value.trim().length > 0);

  return (
    <Card>
      <CardHeader className="gap-3">
        <CardTitle className="flex items-center gap-2 text-xl">
          <Pill size={22} className="text-primary" />
          {data.productName || data.apiName || "Unknown product"}
        </CardTitle>
        <div className="flex flex-wrap gap-2">
          {meta.map((m) => (
            <Badge key={m.label} variant="secondary" className="text-xs">
              <span className="text-muted-foreground mr-1">{m.label}:</span>
              {m.value}
            </Badge>
          ))}
        </div>
      </CardHeader>

      {data.isAIGenerated && (
        <CardContent>
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
            <Sparkles size={16} className="mt-0.5 shrink-0 text-amber-600" />
            <span>
              {data.generationNote ??
                "AI-proposed method — no official monograph was found. Requires laboratory verification."}
            </span>
          </div>
        </CardContent>
      )}
    </Card>
  );
};

export default ResultHeader;
