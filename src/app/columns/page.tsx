"use client";

import { useMemo, useState } from "react";
import { Database, AlertTriangle } from "lucide-react";
import { api } from "@/trpc/react";
import { Button } from "@/components/ui/button";
import ColumnsToolbar, {
  ALL,
  type ColumnFilters,
} from "./components/columns-toolbar";
import ColumnGrid from "./components/column-grid";
import ColumnGridSkeleton from "./components/column-skeleton";
import ColumnDetailSheet from "./components/column-detail-sheet";
import CreateColumnDialog from "./components/create-column-dialog";
import type { ColumnRow } from "./types";

const ColumnsPage = () => {
  const utils = api.useUtils();
  const columnsQuery = api.columns.list.useQuery();

  const [filters, setFilters] = useState<ColumnFilters>({
    search: "",
    manufacturer: ALL,
    phase: ALL,
  });
  const [selected, setSelected] = useState<ColumnRow | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const data = useMemo(() => columnsQuery.data ?? [], [columnsQuery.data]);

  const manufacturers = useMemo(
    () => [...new Set(data.map((c) => c.manufacturer))].sort(),
    [data],
  );
  const phases = useMemo(
    () => [...new Set(data.map((c) => c.phase))].sort(),
    [data],
  );

  const filtered = useMemo(() => {
    const term = filters.search.trim().toLowerCase();
    return data.filter((c) => {
      if (filters.manufacturer !== ALL && c.manufacturer !== filters.manufacturer)
        return false;
      if (filters.phase !== ALL && c.phase !== filters.phase) return false;
      if (
        term &&
        !c.name.toLowerCase().includes(term) &&
        !c.manufacturer.toLowerCase().includes(term)
      )
        return false;
      return true;
    });
  }, [data, filters]);

  const remove = api.columns.remove.useMutation({
    onSuccess: async () => {
      setDetailOpen(false);
      setSelected(null);
      await utils.columns.list.invalidate();
    },
  });

  const openDetail = (column: ColumnRow) => {
    setSelected(column);
    setDetailOpen(true);
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 md:px-8 md:py-12">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 flex h-11 w-11 items-center justify-center rounded-xl">
            <Database size={22} className="text-primary" />
          </div>
          <div>
            <h1 className="font-heading text-2xl font-bold">Column Database</h1>
            <p className="text-muted-foreground text-sm">
              {columnsQuery.isLoading
                ? "Loading columns…"
                : `${data.length} HPLC column${data.length === 1 ? "" : "s"} characterised`}
            </p>
          </div>
        </div>
      </header>

      <div className="mb-6">
        <ColumnsToolbar
          filters={filters}
          onChange={setFilters}
          manufacturers={manufacturers}
          phases={phases}
          onAdd={() => setCreateOpen(true)}
        />
      </div>

      {columnsQuery.isLoading && <ColumnGridSkeleton />}

      {columnsQuery.isError && (
        <div className="border-destructive/30 bg-destructive/5 flex flex-col items-center justify-center rounded-xl border py-16 text-center">
          <AlertTriangle size={26} className="text-destructive mb-3" />
          <p className="text-destructive text-sm font-semibold">
            Could not load columns
          </p>
          <p className="text-muted-foreground mt-1 text-sm">
            {columnsQuery.error.message}
          </p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => columnsQuery.refetch()}
          >
            Retry
          </Button>
        </div>
      )}

      {!columnsQuery.isLoading && !columnsQuery.isError && (
        <>
          {data.length > 0 && (
            <p className="text-muted-foreground mb-3 text-xs">
              Showing {filtered.length} of {data.length}
            </p>
          )}
          <ColumnGrid columns={filtered} onSelect={openDetail} />
        </>
      )}

      <ColumnDetailSheet
        column={selected}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onDelete={(column) => remove.mutate({ id: column.id })}
        isDeleting={remove.isPending}
      />

      <CreateColumnDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={() => void utils.columns.list.invalidate()}
      />
    </div>
  );
};

export default ColumnsPage;
