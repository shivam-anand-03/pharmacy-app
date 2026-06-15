import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataRow, display } from "./shared";
import type { Impurity } from "../types";

const ImpurityCard = ({ impurity }: { impurity: Impurity }) => (
  <Card>
    <CardHeader className="gap-1">
      <CardTitle className="flex items-start justify-between gap-3 text-sm">
        <span>{display(impurity.name)}</span>
        {impurity.acceptanceCriteria && (
          <Badge variant="destructive" className="shrink-0">
            {impurity.acceptanceCriteria}
          </Badge>
        )}
      </CardTitle>
      {impurity.description && (
        <p className="text-muted-foreground text-xs">{impurity.description}</p>
      )}
    </CardHeader>
    <CardContent>
      <div className="grid gap-x-8 gap-y-0 sm:grid-cols-2">
        <DataRow label="Formula" value={display(impurity.molecularFormula)} mono />
        <DataRow label="Mol. weight" value={display(impurity.molecularWeight)} />
        <DataRow label="CAS number" value={display(impurity.casNumber)} mono />
        <DataRow label="RRT" value={display(impurity.relativeRetentionTime)} />
        <DataRow label="logP" value={display(impurity.logP)} />
        <DataRow label="pKa" value={display(impurity.pKa)} />
        <DataRow label="TPSA" value={display(impurity.tpsa)} />
        <DataRow label="H-Bond donors" value={display(impurity.hBondDonors)} />
        <DataRow label="H-Bond acceptors" value={display(impurity.hBondAcceptors)} />
        <DataRow label="Aromatic rings" value={display(impurity.aromaticRings)} />
      </div>
      {impurity.smiles && (
        <DataRow label="SMILES" value={display(impurity.smiles)} mono />
      )}
      {impurity.functionalGroups?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {impurity.functionalGroups.map((g, i) => (
            <Badge key={i} variant="outline" className="text-xs">
              {g}
            </Badge>
          ))}
        </div>
      )}
    </CardContent>
  </Card>
);

const ImpuritiesTab = ({ impurities }: { impurities: Impurity[] }) => {
  if (!impurities?.length) {
    return (
      <Card>
        <CardContent className="text-muted-foreground py-10 text-center text-sm">
          No impurities listed for this product.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-muted-foreground flex items-center gap-2 text-sm">
        <AlertTriangle size={16} className="text-amber-500" />
        {impurities.length} related substance{impurities.length > 1 ? "s" : ""} /
        impurity limit{impurities.length > 1 ? "s" : ""}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {impurities.map((impurity, i) => (
          <ImpurityCard key={i} impurity={impurity} />
        ))}
      </div>
    </div>
  );
};

export default ImpuritiesTab;
