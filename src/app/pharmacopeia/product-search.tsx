"use client";

import { Search, X, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface ProductSearchProps {
  query: string;
  setQuery: (query: string) => void;
  onSearch: (override?: string) => void;
  onReset: () => void;
  isLoading: boolean;
}

const EXAMPLES = ["Aspirin", "Diltiazem Hydrochloride", "Ethambutol", "Ibuprofen"];

const ProductSearch = ({
  query,
  setQuery,
  onSearch,
  onReset,
  isLoading,
}: ProductSearchProps) => {
  const canSearch = query.trim().length >= 2 && !isLoading;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (canSearch) onSearch();
  };

  return (
    <div className="w-full">
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any medicine or API — e.g. Diltiazem Hydrochloride"
            className="h-11 pl-10 text-base"
            autoFocus
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2"
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>
        <Button type="submit" disabled={!canSearch} className="h-11 px-6">
          {isLoading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Searching
            </>
          ) : (
            <>
              <Search size={16} />
              Search
            </>
          )}
        </Button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground text-xs">Try:</span>
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            disabled={isLoading}
            onClick={() => {
              setQuery(example);
              onSearch(example);
            }}
            className="border-border text-muted-foreground hover:bg-accent hover:text-accent-foreground rounded-full border px-3 py-1 text-xs transition-colors disabled:opacity-50"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
};

export default ProductSearch;
