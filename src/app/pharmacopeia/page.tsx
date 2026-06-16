"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Pill, Microscope, AlertTriangle } from "lucide-react";
import { api } from "@/trpc/react";
import { Button } from "@/components/ui/button";
import ProductSearch from "./product-search";
import ResultSkeleton from "./components/result-skeleton";
import type { SearchResult } from "./types";

// Code-split the (heavy) result view: its chunk only loads once a search runs.
const ResultView = dynamic(() => import("./components/result-view"), {
  loading: () => <ResultSkeleton />,
  ssr: false,
});

const EmptyState = () => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-20 text-center">
    <div className="bg-primary/10 mb-4 flex h-14 w-14 items-center justify-center rounded-2xl">
      <Microscope size={26} className="text-primary" />
    </div>
    <h2 className="text-lg font-semibold">Search the pharmacopeia</h2>
    <p className="text-muted-foreground mt-1 max-w-md text-sm">
      Enter any medicine, API, or salt form to retrieve its monograph data —
      molecular descriptors, HPLC assay &amp; impurity methods, related
      substances and source passages.
    </p>
  </div>
);

const ErrorState = ({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) => (
  <div className="border-destructive/30 bg-destructive/5 flex flex-col items-center justify-center rounded-xl border py-16 text-center">
    <AlertTriangle size={26} className="text-destructive mb-3" />
    <h2 className="text-destructive text-base font-semibold">Search failed</h2>
    <p className="text-muted-foreground mt-1 max-w-md text-sm">{message}</p>
    <Button variant="outline" className="mt-4" onClick={onRetry}>
      Try again
    </Button>
  </div>
);

const PharmacopeiaPage = () => {
  const [query, setQuery] = useState("");
  const search = api.ragMethods.searchAndExtract.useMutation();

  const runSearch = (override?: string) => {
    const q = (override ?? query).trim();
    if (q.length < 2) return;
    if (override !== undefined) setQuery(override);
    search.mutate({ query: q });
  };

  const handleReset = () => {
    setQuery("");
    search.reset();
  };

  const result = search.data as SearchResult | undefined;
  console.log("Search result:", result);

  return (
    <div className="mx-auto w-full px-4 py-8 md:px-8 md:py-12">
      <header className="mb-8">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 flex h-11 w-11 items-center justify-center rounded-xl">
            <Pill size={22} className="text-primary" />
          </div>
          <div>
            <h1 className="font-heading text-2xl font-bold">Pharmacopeia</h1>
            <p className="text-muted-foreground text-sm">
              Search any medicine product for its full monograph &amp; HPLC
              method
            </p>
          </div>
        </div>
      </header>

      <div className="mb-8">
        <ProductSearch
          query={query}
          setQuery={setQuery}
          onSearch={runSearch}
          onReset={handleReset}
          isLoading={search.isPending}
        />
      </div>

      {search.isPending && <ResultSkeleton />}

      {!search.isPending && search.isError && (
        <ErrorState
          message={
            search.error?.message ?? "Something went wrong. Please try again."
          }
          onRetry={() => runSearch()}
        />
      )}

      {!search.isPending && !search.isError && result?.response?.data && (
        <ResultView
          data={result.response.data}
          sources={result.response.sources ?? []}
        />
      )}

      {!search.isPending && !search.isError && !result && <EmptyState />}
    </div>
  );
};

export default PharmacopeiaPage;
