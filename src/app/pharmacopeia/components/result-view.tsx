"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ResultHeader from "./result-header";
import OverviewTab from "./overview-tab";
import MolecularTab from "./molecular-tab";
import MethodsTab from "./methods-tab";
import ImpuritiesTab from "./impurities-tab";
import ProceduresTab from "./procedures-tab";
import SourcesTab from "./sources-tab";
import type { ProductData, SearchSource } from "../types";

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "molecular", label: "Molecular Data" },
  { value: "methods", label: "HPLC Methods" },
  { value: "impurities", label: "Impurities" },
  { value: "procedures", label: "Procedures" },
  { value: "sources", label: "Sources" },
] as const;

interface ResultViewProps {
  data: ProductData;
  sources: SearchSource[];
}

const ResultView = ({ data, sources }: ResultViewProps) => {
  return (
    <div className="space-y-6">
      <ResultHeader data={data} />

      <Tabs defaultValue="overview" className="w-full">
        <div className="-mx-1 overflow-x-auto px-1 pb-1">
          <TabsList className="w-max">
            {TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
                {tab.value === "impurities" && data.impurities?.length > 0 && (
                  <span className="bg-muted-foreground/15 ml-1 rounded-full px-1.5 text-[10px]">
                    {data.impurities.length}
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="overview" className="mt-4">
          <OverviewTab data={data} />
        </TabsContent>
        <TabsContent value="molecular" className="mt-4">
          <MolecularTab data={data.molecularData} />
        </TabsContent>
        <TabsContent value="methods" className="mt-4">
          <MethodsTab
            assayMethod={data.assayMethod}
            impurityMethod={data.impurityMethod}
          />
        </TabsContent>
        <TabsContent value="impurities" className="mt-4">
          <ImpuritiesTab impurities={data.impurities} />
        </TabsContent>
        <TabsContent value="procedures" className="mt-4">
          <ProceduresTab data={data} />
        </TabsContent>
        <TabsContent value="sources" className="mt-4">
          <SourcesTab sources={sources} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ResultView;
