import { FlaskConical, AlertTriangle, Droplet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Section, VerbatimText } from "./shared";
import type { ProcedureStep, ProductData } from "../types";

const formatCategory = (category: string) =>
  category.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const StepCard = ({ step }: { step: ProcedureStep }) => {
  const values = Object.entries(step.extractedValues ?? {}).filter(
    ([, v]) => v !== null && v !== undefined && v !== "",
  );

  return (
    <li className="rounded-lg border bg-muted/30 p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold">{step.label}</span>
        <Badge variant="outline" className="text-[10px] uppercase">
          {formatCategory(step.category)}
        </Badge>
      </div>
      <p className="text-foreground/90 text-sm whitespace-pre-wrap">
        {step.description}
      </p>
      {values.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {values.map(([key, value]) => (
            <Badge key={key} variant="secondary" className="text-[11px]">
              {key}: {String(value)}
            </Badge>
          ))}
        </div>
      )}
    </li>
  );
};

const StepList = ({ steps }: { steps: ProcedureStep[] }) => {
  if (!steps?.length) {
    return (
      <p className="text-muted-foreground text-sm italic">
        No structured steps available.
      </p>
    );
  }
  return (
    <ol className="space-y-3">
      {steps.map((step, i) => (
        <StepCard key={i} step={step} />
      ))}
    </ol>
  );
};

const ProceduresTab = ({ data }: { data: ProductData }) => {
  return (
    <div className="space-y-6">
      <Section title="Assay Procedure Steps" icon={FlaskConical}>
        <StepList steps={data.assayProcedureSteps} />
      </Section>

      <Section title="Assay — Detailed Procedure" icon={FlaskConical}>
        <VerbatimText text={data.assayDetailedProcedure} />
      </Section>

      <Section title="Impurity Procedure Steps" icon={AlertTriangle}>
        <StepList steps={data.impurityProcedureSteps} />
      </Section>

      <Section title="Organic Impurities — Detailed Procedure" icon={AlertTriangle}>
        <VerbatimText text={data.impurityDetailedProcedure} />
      </Section>

      {data.dissolutionDetailedProcedure?.trim() && (
        <Section title="Dissolution — Detailed Procedure" icon={Droplet}>
          <VerbatimText text={data.dissolutionDetailedProcedure} />
        </Section>
      )}
    </div>
  );
};

export default ProceduresTab;
