import { SearchX } from "lucide-react";
import ColumnCard from "./column-card";
import type { ColumnRow } from "../types";

const ColumnGrid = ({
  columns,
  onSelect,
}: {
  columns: ColumnRow[];
  onSelect: (column: ColumnRow) => void;
}) => {
  if (columns.length === 0) {
    return (
      <div className="text-muted-foreground flex flex-col items-center justify-center rounded-xl border border-dashed py-20 text-center">
        <SearchX size={26} className="mb-3" />
        <p className="text-sm font-medium">No columns match your filters</p>
        <p className="mt-1 text-xs">Try a different search term or clear the filters.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {columns.map((column) => (
        <ColumnCard key={column.id} column={column} onSelect={onSelect} />
      ))}
    </div>
  );
};

export default ColumnGrid;
