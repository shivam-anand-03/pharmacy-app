import { BookOpen, ListChecks, TestTubes } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Section, VerbatimText, display } from "./shared";
import type { ProductData } from "../types";

const OverviewTab = ({ data }: { data: ProductData }) => {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Section title="Definition" icon={BookOpen} className="lg:col-span-2">
        <VerbatimText text={data.definition} />
      </Section>

      <Section title="Identification Tests" icon={ListChecks}>
        {data.identificationTests?.length ? (
          <ul className="space-y-3">
            {data.identificationTests.map((test, i) => (
              <li key={i} className="rounded-lg border bg-muted/30 p-3">
                <p className="text-sm font-semibold">{display(test.test)}</p>
                <p className="text-muted-foreground mt-1 text-sm whitespace-pre-wrap">
                  {display(test.procedure)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm italic">
            No identification tests listed.
          </p>
        )}
      </Section>

      <Section title="Reference Standards" icon={TestTubes}>
        {data.referenceStandards?.length ? (
          <div className="flex flex-wrap gap-2">
            {data.referenceStandards.map((std, i) => (
              <Badge key={i} variant="secondary" className="h-auto py-1 text-xs">
                {std}
              </Badge>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm italic">
            No reference standards listed.
          </p>
        )}
      </Section>
    </div>
  );
};

export default OverviewTab;
