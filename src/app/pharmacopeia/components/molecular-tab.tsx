import {
  Atom,
  Droplets,
  ShieldCheck,
  Layers,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Section, DataRow, StatTile, display } from "./shared";
import type { MolecularData, Stability } from "../types";

/** Prefer a descriptive sentence, else a value + unit, else an em-dash. */
const solubilityText = (
  description: string | undefined,
  value: string | number | undefined,
  unit?: string,
): string => {
  if (description && description.trim().length > 0) return description;
  if (value === undefined || value === null || value === "" || value === 0)
    return "—";
  return unit ? `${value} ${unit}` : String(value);
};

const StabilityFlag = ({ label, value }: { label: string; value?: boolean }) => (
  <div className="flex items-center gap-2 text-sm">
    {value ? (
      <CheckCircle2 size={16} className="text-emerald-600" />
    ) : (
      <XCircle size={16} className="text-muted-foreground" />
    )}
    <span className={value ? "font-medium" : "text-muted-foreground"}>{label}</span>
  </div>
);

const StabilityPanel = ({ stability }: { stability: Stability }) => (
  <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2">
      <StabilityFlag label="Acid stable" value={stability.acidStable} />
      <StabilityFlag label="Base stable" value={stability.baseStable} />
      <StabilityFlag label="Light sensitive" value={stability.lightSensitive} />
      <StabilityFlag
        label="Oxidation sensitive"
        value={stability.oxidationSensitive}
      />
    </div>
    {stability.notes && (
      <p className="text-muted-foreground border-t pt-2 text-sm">
        {stability.notes}
      </p>
    )}
  </div>
);

const MolecularTab = ({ data }: { data: MolecularData }) => {
  const descriptors: Array<{ label: string; value: React.ReactNode; hint?: string }> =
    [
      { label: "Mol. Weight", value: display(data.molecularWeight), hint: "g/mol" },
      { label: "logP", value: display(data.logP) },
      { label: "logD", value: display(data.logD) },
      { label: "pKa", value: display(data.pKa) },
      { label: "TPSA", value: display(data.tpsa), hint: "Å²" },
      { label: "H-Bond Donors", value: display(data.hBondDonors) },
      { label: "H-Bond Acceptors", value: display(data.hBondAcceptors) },
      { label: "Rotatable Bonds", value: display(data.rotatableBonds) },
      { label: "Aromatic Rings", value: display(data.aromaticRings) },
      { label: "Ring Count", value: display(data.ringCount) },
      { label: "Halogen Count", value: display(data.halogenCount) },
      { label: "Formal Charge", value: display(data.formalCharge) },
    ];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Section
        title="Molecular Descriptors"
        icon={Atom}
        className="lg:col-span-2"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {descriptors.map((d) => (
            <StatTile key={d.label} label={d.label} value={d.value} hint={d.hint} />
          ))}
        </div>
      </Section>

      <Section title="Structure" icon={Layers}>
        <div className="space-y-0">
          <DataRow label="Name" value={display(data.name)} />
          <DataRow label="Formula" value={display(data.molecularFormula)} mono />
          <DataRow label="SMILES" value={display(data.smiles)} mono />
          <DataRow
            label="Net charge @ method pH"
            value={display(data.netChargeAtMethodPH)}
          />
          <DataRow
            label="UV λmax"
            value={
              data.uvLambdaMax?.length
                ? data.uvLambdaMax.map((v) => `${v} nm`).join(", ")
                : "—"
            }
          />
        </div>
        {data.functionalGroups?.length > 0 && (
          <div className="mt-4">
            <p className="text-muted-foreground mb-2 text-xs">Functional groups</p>
            <div className="flex flex-wrap gap-2">
              {data.functionalGroups.map((group, i) => (
                <Badge key={i} variant="outline" className="text-xs">
                  {group}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </Section>

      <Section title="Solubility" icon={Droplets}>
        <DataRow
          label="Water"
          value={solubilityText(
            data.waterSolubility?.description,
            data.waterSolubility?.value,
            data.waterSolubility?.unit,
          )}
        />
        <DataRow
          label="Acetonitrile"
          value={solubilityText(
            data.acnSolubility?.description,
            data.acnSolubility?.value,
          )}
        />
        <DataRow
          label="Methanol"
          value={solubilityText(
            data.methanolSolubility?.description,
            data.methanolSolubility?.value,
          )}
        />
      </Section>

      {data.stability && (
        <Section title="Stability" icon={ShieldCheck} className="lg:col-span-2">
          <StabilityPanel stability={data.stability} />
        </Section>
      )}
    </div>
  );
};

export default MolecularTab;
